package com.hospital.facturacion.service.paciente

import com.hospital.facturacion.domain.copago.IntencionPago

sealed interface ResultadoPreparacion {
    data class Lista(val intencion: IntencionPago) : ResultadoPreparacion

    data object PasarelaNoDisponible : ResultadoPreparacion
}

/** Lo que impide abrir el cobro del copago en la web. */
sealed interface ImpedimentoPago : ResultadoPreparacion {
    data object SinCopago : ImpedimentoPago

    data object YaPagado : ImpedimentoPago

    data object NoEditable : ImpedimentoPago
}
