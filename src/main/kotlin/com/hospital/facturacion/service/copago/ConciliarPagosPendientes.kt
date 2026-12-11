package com.hospital.facturacion.service.copago

import com.hospital.facturacion.domain.copago.IntentosPago
import java.time.Clock
import java.time.Duration

/**
 * Registra los pagos aprobados después de que el paciente cerró el portal, por ejemplo un PSE que el banco resolvió más
 * tarde. Revisa solo los intentos de la `ventana` reciente; las citas ya pagadas no se consultan en la pasarela.
 */
class ConciliarPagosPendientes(
    private val intentos: IntentosPago,
    private val conciliar: ConciliarPagoCopago,
    private val reloj: Clock,
    private val ventana: Duration,
) {
    fun ejecutar() {
        intentos.desde(reloj.instant().minus(ventana)).map { it.cita }.distinct().forEach(conciliar::ejecutar)
    }
}
