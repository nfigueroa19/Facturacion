package com.hospital.facturacion.service.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.IntentosPago
import com.hospital.facturacion.domain.copago.PagoCopago
import com.hospital.facturacion.domain.copago.PagosCopago
import com.hospital.facturacion.domain.copago.PasarelaPagos
import java.time.Clock

sealed interface SituacionPago {
    data class Pagado(val pago: PagoCopago) : SituacionPago

    /** El último intento sigue sin empezar: se reutiliza su página de pago en lugar de crear otro cobro. */
    data class PorPagar(val intento: IntentoPago) : SituacionPago

    data object EnCurso : SituacionPago

    data object SinPago : SituacionPago

    data object NoDisponible : SituacionPago
}

/**
 * La pasarela no avisa los pagos: se pregunta por el último intento de la cita y, si quedó aprobado, se registra. No
 * exige que la solicitud admita cambios del paciente: el dinero ya se cobró y el pago debe quedar.
 */
class ConciliarPagoCopago(
    private val pagos: PagosCopago,
    private val intentos: IntentosPago,
    private val pasarela: PasarelaPagos,
    private val reloj: Clock,
) {
    fun ejecutar(cita: CitaId): SituacionPago {
        pagos.buscar(cita)?.let { return SituacionPago.Pagado(it) }
        val intento = intentos.ultimo(cita) ?: return SituacionPago.SinPago
        return when (val estado = pasarela.consultar(intento)) {
            is EstadoPago.Aprobado -> SituacionPago.Pagado(registrar(intento, estado.referencia))
            EstadoPago.SinIniciar -> SituacionPago.PorPagar(intento)
            EstadoPago.EnCurso -> SituacionPago.EnCurso
            EstadoPago.NoAprobado -> SituacionPago.SinPago
            EstadoPago.NoDisponible -> SituacionPago.NoDisponible
        }
    }

    private fun registrar(intento: IntentoPago, referencia: String) =
        PagoCopago(referencia, intento.copago, reloj.instant()).also { pagos.guardar(intento.cita, it) }
}
