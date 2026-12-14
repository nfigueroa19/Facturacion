package com.hospital.facturacion.service.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.IntentosPago
import com.hospital.facturacion.domain.copago.PagoCopago
import com.hospital.facturacion.domain.copago.PagosCopago
import com.hospital.facturacion.domain.copago.PasarelaPagos
import java.time.Clock
import java.time.Duration

sealed interface SituacionPago {
    data class Pagado(val pago: PagoCopago) : SituacionPago

    /** El último intento vigente sigue sin empezar: se reutiliza su página de pago en lugar de crear otro cobro. */
    data class PorPagar(val intento: IntentoPago) : SituacionPago

    data object EnCurso : SituacionPago

    data object SinPago : SituacionPago

    data object NoDisponible : SituacionPago
}

/**
 * La pasarela no avisa los pagos: se pregunta por los intentos de la cita y, si alguno quedó aprobado, se registra. Se
 * revisan todos, no solo el último: un intento abandonado puede pagarse tarde. No exige que la solicitud admita cambios
 * del paciente: el dinero ya se cobró y el pago debe quedar. `vigencia` es lo que dura un intento sin iniciar.
 */
class ConciliarPagoCopago(
    private val pagos: PagosCopago,
    private val intentos: IntentosPago,
    private val pasarela: PasarelaPagos,
    private val reloj: Clock,
    private val vigencia: Duration,
) {
    fun ejecutar(cita: CitaId): SituacionPago {
        pagos.buscar(cita)?.let { return SituacionPago.Pagado(it) }
        val consultados = mutableListOf<Pair<IntentoPago, EstadoPago>>()
        for (intento in intentos.deCita(cita)) {
            val estado = pasarela.consultar(intento)
            if (estado is EstadoPago.Aprobado) return SituacionPago.Pagado(registrar(intento, estado.referencia))
            consultados += intento to estado
        }
        return situacionSinAprobar(consultados, reloj.instant().minus(vigencia))
    }

    private fun registrar(intento: IntentoPago, referencia: String) =
        PagoCopago(referencia, intento.copago, reloj.instant()).also { pagos.guardar(intento.cita, it) }
}
