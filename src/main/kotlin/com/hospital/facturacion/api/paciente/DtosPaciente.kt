package com.hospital.facturacion.api.paciente

import com.hospital.facturacion.api.prefactura.CampoDto
import com.hospital.facturacion.api.prefactura.CitaDto
import com.hospital.facturacion.api.prefactura.NovedadDto
import com.hospital.facturacion.api.prefactura.PagoDto
import com.hospital.facturacion.api.prefactura.aDto
import com.hospital.facturacion.domain.copago.CampoPagador
import com.hospital.facturacion.domain.copago.Pagador
import com.hospital.facturacion.domain.copago.TipoDocumentoPagador
import com.hospital.facturacion.domain.formulario.ErrorCampo
import com.hospital.facturacion.domain.formulario.FormularioPrefactura
import com.hospital.facturacion.domain.prefactura.EstadoPrefactura
import com.hospital.facturacion.domain.prefactura.SolicitudPrefactura
import com.hospital.facturacion.domain.soporte.TipoSoporte
import com.hospital.facturacion.service.copago.SituacionPago
import com.hospital.facturacion.service.paciente.PrefacturaPaciente
import kotlinx.serialization.Serializable

@Serializable
data class AccesoPacienteDto(val identificacion: String, val codigoAcceso: String)

@Serializable
data class TokenDto(val token: String)

@Serializable
data class SolicitudPacienteDto(
    val consecutivo: String,
    val estado: EstadoPrefactura,
    val fechaEnvio: String,
    val datos: Map<String, String>,
    val novedades: List<NovedadDto>,
)

@Serializable
data class PrefacturaPacienteDto(
    val cita: CitaDto,
    val formulario: List<CampoDto>,
    val soportes: Set<TipoSoporte>,
    val pago: PagoDto?,
    val solicitud: SolicitudPacienteDto?,
    val tamanoMaximoSoporteBytes: Int,
)

@Serializable
data class PagadorDto(
    val tipoDocumento: TipoDocumentoPagador,
    val identificacion: String,
    val nombre: String,
    val email: String,
    val telefono: String,
)

/** Página de la pasarela donde el pagador paga; el portal la abre en otra pestaña. */
@Serializable
data class InicioPagoDto(val url: String)

@Serializable
data class ErroresPagadorDto(val errores: Set<CampoPagador>)

enum class EstadoCopago { PAGADO, POR_PAGAR, EN_CURSO, SIN_PAGO, NO_DISPONIBLE }

/** `url` solo viene en POR_PAGAR: la página del intento que el pagador aún no empezó. */
@Serializable
data class EstadoCopagoDto(val estado: EstadoCopago, val pago: PagoDto?, val url: String?)

@Serializable
data class DatosPacienteDto(val datos: Map<String, String>)

@Serializable
data class RadicacionDto(val consecutivo: String, val estado: EstadoPrefactura)

@Serializable
data class ErroresRadicacionDto(val errores: Map<String, ErrorCampo>, val soportesFaltantes: Set<TipoSoporte>)

fun PrefacturaPaciente.aDto(formulario: FormularioPrefactura, tamanoMaximoSoporteBytes: Int) = PrefacturaPacienteDto(
    cita = expediente.cita.aDto(),
    formulario = formulario.campos.map { it.aDto() },
    soportes = expediente.soportes,
    pago = expediente.pago?.aDto(),
    solicitud = solicitud?.aDtoPaciente(),
    tamanoMaximoSoporteBytes = tamanoMaximoSoporteBytes,
)

private fun SolicitudPrefactura.aDtoPaciente() =
    SolicitudPacienteDto(consecutivo.valor, estado, fechaEnvio.toString(), datos.valores, novedades.map { it.aDto() })

fun PagadorDto.aDominio() = Pagador(tipoDocumento, identificacion.trim(), nombre.trim(), email.trim(), telefono.trim())

fun SituacionPago.aDto() = when (this) {
    is SituacionPago.Pagado -> EstadoCopagoDto(EstadoCopago.PAGADO, pago.aDto(), null)
    is SituacionPago.PorPagar -> EstadoCopagoDto(EstadoCopago.POR_PAGAR, null, intento.url)
    SituacionPago.EnCurso -> EstadoCopagoDto(EstadoCopago.EN_CURSO, null, null)
    SituacionPago.SinPago -> EstadoCopagoDto(EstadoCopago.SIN_PAGO, null, null)
    SituacionPago.NoDisponible -> EstadoCopagoDto(EstadoCopago.NO_DISPONIBLE, null, null)
}
