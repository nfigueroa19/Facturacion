package com.hospital.facturacion.domain.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import java.time.Instant

/** Identificador único de cada intento ante la pasarela (campo `Factura` de 1cero1, máximo 18 caracteres). */
@JvmInline
value class CodigoFactura private constructor(val valor: String) {
    companion object {
        private val PATRON = Regex("[A-Z0-9]{1,18}")

        fun de(valor: String): CodigoFactura? = valor.takeIf(PATRON::matches)?.let(::CodigoFactura)
    }
}

fun interface GeneradorFactura {
    fun nuevo(): CodigoFactura
}

/** Transacción creada en la pasarela para cobrar el copago de una cita. `url` es la página de pago de la pasarela. */
data class IntentoPago(val factura: CodigoFactura, val cita: CitaId, val copago: Copago, val url: String, val fecha: Instant)

interface IntentosPago {
    fun guardar(intento: IntentoPago)

    /** El intento más reciente de la cita, o null si nunca se inició un pago. */
    fun ultimo(cita: CitaId): IntentoPago?

    /** Intentos creados después de `instante`, para conciliar los pagos que nadie volvió a consultar. */
    fun desde(instante: Instant): List<IntentoPago>
}
