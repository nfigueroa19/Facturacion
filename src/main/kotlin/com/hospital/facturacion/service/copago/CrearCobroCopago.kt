package com.hospital.facturacion.service.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.GeneradorFactura
import com.hospital.facturacion.domain.copago.InicioPago
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.IntentosPago
import com.hospital.facturacion.domain.copago.Pagador
import com.hospital.facturacion.domain.copago.PasarelaPagos
import java.time.Clock

/** Crea la transacción en la pasarela con un código de factura nuevo y guarda el intento. Null si la pasarela falló. */
class CrearCobroCopago(
    private val pasarela: PasarelaPagos,
    private val intentos: IntentosPago,
    private val generador: GeneradorFactura,
    private val reloj: Clock,
) {
    fun ejecutar(cita: CitaId, copago: Copago, pagador: Pagador): IntentoPago? {
        val factura = generador.nuevo()
        val url = when (val inicio = pasarela.iniciar(factura, cita, copago, pagador)) {
            is InicioPago.Iniciado -> inicio.url
            InicioPago.NoDisponible -> return null
        }
        return IntentoPago(factura, cita, copago, url, reloj.instant()).also(intentos::guardar)
    }
}
