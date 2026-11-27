package com.hospital.facturacion.domain.copago

import com.hospital.facturacion.domain.cita.Cita
import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import java.time.Instant

data class PagoCopago(val referencia: String, val copago: Copago, val fecha: Instant)

/**
 * ID de la transacción que la pasarela avisa por su URL de eventos. El número de la tarjeta nunca llega al backend: el
 * navegador la tokeniza directamente en Wompi, y así se mantiene el alcance PCI mínimo.
 */
@JvmInline
value class TokenPago private constructor(val valor: String) {
    companion object {
        private val PATRON = Regex("[A-Za-z0-9_-]{1,100}")

        fun de(valor: String): TokenPago? = valor.takeIf(PATRON::matches)?.let(::TokenPago)
    }
}

sealed interface ResultadoPasarela {
    data class Aprobado(val referencia: String) : ResultadoPasarela

    /** La transacción no existe, no es de este copago o la pasarela no la aprobó. */
    data object NoAprobado : ResultadoPasarela

    /** La pasarela no respondió o la transacción sigue en curso: se puede volver a verificar. */
    data object NoDisponible : ResultadoPasarela
}

/** Verifica en la pasarela del hospital una transacción avisada. El proveedor y el convenio siguen abiertos (P-14). */
fun interface PasarelaPagos {
    fun verificar(cita: Cita, copago: Copago, transaccion: TokenPago): ResultadoPasarela
}

interface PagosCopago {
    fun guardar(cita: CitaId, pago: PagoCopago)

    fun buscar(cita: CitaId): PagoCopago?
}
