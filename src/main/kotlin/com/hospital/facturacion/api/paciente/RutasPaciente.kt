package com.hospital.facturacion.api.paciente

import com.hospital.facturacion.api.plataforma.AUTENTICACION_PACIENTE
import com.hospital.facturacion.api.plataforma.PacienteAutenticado
import com.hospital.facturacion.api.plataforma.SinCache
import com.hospital.facturacion.api.plataforma.recibirBytesHasta
import com.hospital.facturacion.api.plataforma.responderError
import com.hospital.facturacion.api.prefactura.aDto
import com.hospital.facturacion.domain.cita.AgendaCitas
import com.hospital.facturacion.domain.cita.Cita
import com.hospital.facturacion.domain.formulario.FormularioPrefactura
import com.hospital.facturacion.domain.soporte.MotivoRechazoPdf
import com.hospital.facturacion.domain.soporte.TipoSoporte
import com.hospital.facturacion.service.copago.ConciliarPagoCopago
import com.hospital.facturacion.service.paciente.CargarSoporte
import com.hospital.facturacion.service.paciente.ConsultarPrefacturaPaciente
import com.hospital.facturacion.service.paciente.ImpedimentoPago
import com.hospital.facturacion.service.paciente.IniciarSesionPaciente
import com.hospital.facturacion.service.paciente.IniciarPagoCopago
import com.hospital.facturacion.service.paciente.RadicarSolicitud
import com.hospital.facturacion.service.paciente.ResultadoCarga
import com.hospital.facturacion.service.paciente.ResultadoInicioPago
import com.hospital.facturacion.service.paciente.ResultadoRadicacion
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.ApplicationCall
import io.ktor.server.auth.authenticate
import io.ktor.server.auth.principal
import io.ktor.server.request.receive
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.RoutingContext
import io.ktor.server.routing.get
import io.ktor.server.routing.post
import io.ktor.server.routing.put
import io.ktor.server.routing.route

class CasosPaciente(
    val agenda: AgendaCitas,
    val formulario: FormularioPrefactura,
    val iniciarSesion: IniciarSesionPaciente,
    val consultar: ConsultarPrefacturaPaciente,
    val cargarSoporte: CargarSoporte,
    val iniciarPago: IniciarPagoCopago,
    val conciliarPago: ConciliarPagoCopago,
    val radicar: RadicarSolicitud,
    val tamanoMaximoSoporteBytes: Int,
)

fun Route.rutasPaciente(casos: CasosPaciente) {
    route("/api/paciente") {
        install(SinCache)
        post("/sesion") {
            val acceso = call.receive<AccesoPacienteDto>()
            val token = casos.iniciarSesion.ejecutar(acceso.identificacion, acceso.codigoAcceso)
            if (token == null) call.responderError(HttpStatusCode.Unauthorized, "credenciales") else call.respond(TokenDto(token.valor))
        }
        authenticate(AUTENTICACION_PACIENTE) {
            get("/prefactura") { conCita(casos) { call.respond(casos.consultar.ejecutar(it).aDto(casos.formulario, casos.tamanoMaximoSoporteBytes)) } }
            put("/soportes/{tipo}") { conCita(casos) { cargarSoporte(call, casos, it) } }
            get("/copago") { conCita(casos) { call.respond(casos.conciliarPago.ejecutar(it.id).aDto()) } }
            post("/copago/pago") {
                conCita(casos) { call.responderInicio(casos.iniciarPago.ejecutar(it, call.receive<PagadorDto>().aDominio())) }
            }
            post("/solicitud") {
                conCita(casos) { call.responderRadicacion(casos.radicar.ejecutar(it, call.receive<DatosPacienteDto>().datos)) }
            }
        }
    }
}

// La cita de la sesión puede haber salido de la agenda: se trata como sesión vencida.
private suspend fun RoutingContext.conCita(casos: CasosPaciente, accion: suspend (Cita) -> Unit) {
    val cita = call.principal<PacienteAutenticado>()?.cita?.let(casos.agenda::buscar)
    if (cita == null) call.respond(HttpStatusCode.Unauthorized) else accion(cita)
}

private suspend fun cargarSoporte(call: ApplicationCall, casos: CasosPaciente, cita: Cita) {
    val tipo = TipoSoporte.entries.firstOrNull { it.name == call.parameters["tipo"] }
        ?: return call.respond(HttpStatusCode.NotFound)
    val bytes = call.recibirBytesHasta(casos.tamanoMaximoSoporteBytes)
        ?: return call.responderError(HttpStatusCode.UnprocessableEntity, MotivoRechazoPdf.EXCEDE_TAMANO.name)
    when (val resultado = casos.cargarSoporte.ejecutar(cita.id, tipo, bytes)) {
        ResultadoCarga.Cargado -> call.respond(HttpStatusCode.NoContent)
        ResultadoCarga.NoEditable -> call.responderError(HttpStatusCode.Conflict, "no-editable")
        is ResultadoCarga.Rechazado -> call.responderError(HttpStatusCode.UnprocessableEntity, resultado.motivo.name)
    }
}

private suspend fun ApplicationCall.responderInicio(resultado: ResultadoInicioPago) = when (resultado) {
    is ResultadoInicioPago.Lista -> respond(InicioPagoDto(resultado.url))
    is ResultadoInicioPago.DatosInvalidos -> respond(HttpStatusCode.UnprocessableEntity, ErroresPagadorDto(resultado.errores))
    ResultadoInicioPago.PasarelaNoDisponible -> responderError(HttpStatusCode.ServiceUnavailable, "pasarela-no-disponible")
    is ImpedimentoPago -> responderImpedimento(resultado)
}

private suspend fun ApplicationCall.responderImpedimento(impedimento: ImpedimentoPago) = when (impedimento) {
    ImpedimentoPago.SinCopago -> responderError(HttpStatusCode.Conflict, "sin-copago")
    ImpedimentoPago.YaPagado -> responderError(HttpStatusCode.Conflict, "ya-pagado")
    ImpedimentoPago.NoEditable -> responderError(HttpStatusCode.Conflict, "no-editable")
    ImpedimentoPago.EnCurso -> responderError(HttpStatusCode.Conflict, "pago-en-curso")
}

private suspend fun ApplicationCall.responderRadicacion(resultado: ResultadoRadicacion) = when (resultado) {
    is ResultadoRadicacion.Radicada -> respond(RadicacionDto(resultado.solicitud.consecutivo.valor, resultado.solicitud.estado))
    is ResultadoRadicacion.DatosInvalidos ->
        respond(HttpStatusCode.UnprocessableEntity, ErroresRadicacionDto(resultado.errores, emptySet()))
    is ResultadoRadicacion.FaltanSoportes ->
        respond(HttpStatusCode.UnprocessableEntity, ErroresRadicacionDto(emptyMap(), resultado.tipos))
    ResultadoRadicacion.NoEditable -> responderError(HttpStatusCode.Conflict, "no-editable")
}
