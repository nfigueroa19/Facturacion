package com.hospital.facturacion.service.paciente

import com.hospital.facturacion.domain.copago.CampoPagador

sealed interface ResultadoInicioPago {
    /** Página de la pasarela donde el pagador elige el medio y paga. */
    data class Lista(val url: String) : ResultadoInicioPago

    data class DatosInvalidos(val errores: Set<CampoPagador>) : ResultadoInicioPago

    data object PasarelaNoDisponible : ResultadoInicioPago
}

/** Lo que impide abrir el cobro del copago en la web. */
sealed interface ImpedimentoPago : ResultadoInicioPago {
    data object SinCopago : ImpedimentoPago

    data object YaPagado : ImpedimentoPago

    data object NoEditable : ImpedimentoPago

    /** El banco aún no resuelve el intento anterior: otro cobro podría duplicar el pago (P-27). */
    data object EnCurso : ImpedimentoPago
}
