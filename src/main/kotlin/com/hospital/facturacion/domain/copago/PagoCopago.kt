package com.hospital.facturacion.domain.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import java.time.Instant

/** `referencia` es la que la pasarela asigna al pago aprobado: el CUS de PSE o, si no lo trae, el código del intento. */
data class PagoCopago(val referencia: String, val copago: Copago, val fecha: Instant)

interface PagosCopago {
    fun guardar(cita: CitaId, pago: PagoCopago)

    fun buscar(cita: CitaId): PagoCopago?
}
