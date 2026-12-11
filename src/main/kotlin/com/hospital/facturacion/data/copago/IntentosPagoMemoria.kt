package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.IntentosPago
import java.time.Instant
import java.util.concurrent.ConcurrentHashMap

class IntentosPagoMemoria : IntentosPago {
    private val intentos = ConcurrentHashMap<CodigoFactura, IntentoPago>()

    override fun guardar(intento: IntentoPago) {
        intentos[intento.factura] = intento
    }

    override fun ultimo(cita: CitaId): IntentoPago? = intentos.values.filter { it.cita == cita }.maxByOrNull(IntentoPago::fecha)

    override fun desde(instante: Instant): List<IntentoPago> = intentos.values.filter { it.fecha.isAfter(instante) }
}
