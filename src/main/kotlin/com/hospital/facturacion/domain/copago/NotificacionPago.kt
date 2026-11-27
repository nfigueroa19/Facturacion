package com.hospital.facturacion.domain.copago

import com.hospital.facturacion.domain.cita.CitaId

/**
 * Aviso de la pasarela de que se aprobó una transacción de la cita. Llega servidor a servidor, aunque el paciente haya
 * cerrado el navegador. `transaccion` se vuelve a verificar en la pasarela antes de registrar el pago.
 */
data class NotificacionPago(val cita: CitaId, val transaccion: TokenPago)

sealed interface LecturaNotificacion {
    data class Pago(val notificacion: NotificacionPago) : LecturaNotificacion

    /** Aviso auténtico que no aprueba un pago: otro tipo de evento, una transacción no aprobada o de otro sistema. */
    data object SinPago : LecturaNotificacion

    /** Sin firma, con una firma que no coincide o con un cuerpo ilegible: el aviso no viene de la pasarela. */
    data object FirmaInvalida : LecturaNotificacion
}

/** Interpreta y autentica el cuerpo que la pasarela envía a la URL de eventos. */
fun interface NotificacionesPasarela {
    fun leer(cuerpo: String): LecturaNotificacion
}
