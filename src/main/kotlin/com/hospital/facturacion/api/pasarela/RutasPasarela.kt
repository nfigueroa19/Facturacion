package com.hospital.facturacion.api.pasarela

import com.hospital.facturacion.api.plataforma.recibirBytesHasta
import com.hospital.facturacion.service.copago.RegistrarPagoNotificado
import com.hospital.facturacion.service.copago.ResultadoNotificacion
import io.ktor.http.HttpStatusCode
import io.ktor.server.application.log
import io.ktor.server.response.respond
import io.ktor.server.routing.Route
import io.ktor.server.routing.post

// Los eventos de Wompi pesan unos pocos KB; el límite evita leer cuerpos arbitrarios sin autenticar.
private const val TAMANO_MAXIMO_EVENTO = 64 * 1024

/**
 * URL de eventos que se configura en el panel de Wompi. No usa sesión: la firma del evento la reemplaza. Wompi reintenta
 * lo que no reciba con 200, así que solo la pasarela caída responde con error reintentable.
 */
fun Route.rutasPasarela(registrar: RegistrarPagoNotificado) {
    post("/api/pasarela/wompi/eventos") {
        val cuerpo = call.recibirBytesHasta(TAMANO_MAXIMO_EVENTO)?.takeIf { it.size <= TAMANO_MAXIMO_EVENTO }
            ?: return@post call.respond(HttpStatusCode.PayloadTooLarge)
        val resultado = registrar.ejecutar(cuerpo.decodeToString())
        if (resultado is ResultadoNotificacion.PagoDuplicado) {
            // IDs internos y de Wompi, sin datos del paciente: bastan para ubicar el cobro y devolverlo.
            val (cita, transaccion) = resultado.notificacion
            call.application.log.warn("Segundo pago aprobado: cita {}, transacción {}", cita.valor, transaccion.valor)
        }
        call.respond(estadoDe(resultado))
    }
}

private fun estadoDe(resultado: ResultadoNotificacion) = when (resultado) {
    ResultadoNotificacion.Registrado, ResultadoNotificacion.SinCambios, is ResultadoNotificacion.PagoDuplicado -> HttpStatusCode.OK
    ResultadoNotificacion.FirmaInvalida -> HttpStatusCode.Unauthorized
    ResultadoNotificacion.PasarelaNoDisponible -> HttpStatusCode.ServiceUnavailable
}
