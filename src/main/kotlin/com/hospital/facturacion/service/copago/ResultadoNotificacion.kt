package com.hospital.facturacion.service.copago

import com.hospital.facturacion.domain.copago.NotificacionPago

sealed interface ResultadoNotificacion {
    data object Registrado : ResultadoNotificacion

    /** Aviso repetido, sin pago aprobado o de una cita que ya no está en la agenda. */
    data object SinCambios : ResultadoNotificacion

    data object FirmaInvalida : ResultadoNotificacion

    /** La pasarela no respondió o la transacción seguía en curso al verificarla: el aviso se debe reintentar. */
    data object PasarelaNoDisponible : ResultadoNotificacion

    /** La cita ya tenía otro pago aprobado: el paciente pagó dos veces y alguien debe revisar la devolución (P-27). */
    data class PagoDuplicado(val notificacion: NotificacionPago) : ResultadoNotificacion
}
