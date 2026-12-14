package com.hospital.facturacion.service.copago

import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.IntentoPago
import java.time.Instant

/**
 * Situación de una cita sin pago aprobado, dado lo que la pasarela dice de cada intento (del más reciente al más
 * antiguo). Un tiempo de espera no es un fallo: mientras algún intento esté en curso o sin respuesta no se abre otro
 * cobro. Un intento sin iniciar que pasó de `limite` se da por abandonado y deja de bloquear al paciente.
 */
internal fun situacionSinAprobar(consultados: List<Pair<IntentoPago, EstadoPago>>, limite: Instant): SituacionPago {
    val estados = consultados.map { it.second }
    return when {
        EstadoPago.EnCurso in estados -> SituacionPago.EnCurso
        EstadoPago.NoDisponible in estados -> SituacionPago.NoDisponible
        else -> consultados.firstOrNull { (intento, estado) -> estado == EstadoPago.SinIniciar && intento.fecha.isAfter(limite) }
            ?.let { SituacionPago.PorPagar(it.first) } ?: SituacionPago.SinPago
    }
}
