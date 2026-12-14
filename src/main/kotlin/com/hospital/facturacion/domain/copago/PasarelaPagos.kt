package com.hospital.facturacion.domain.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago

sealed interface InicioPago {
    data class Iniciado(val url: String) : InicioPago

    /** La pasarela no respondió o no entregó la página de pago. */
    data object NoDisponible : InicioPago
}

sealed interface EstadoPago {
    data class Aprobado(val referencia: String) : EstadoPago

    /** Transacción creada que el pagador aún no empezó a pagar: su página de pago sirve mientras el intento esté vigente. */
    data object SinIniciar : EstadoPago

    /** El banco aún no da un estado final: no se debe crear otro cobro. */
    data object EnCurso : EstadoPago

    /** Fallida, rechazada, inexistente o por otro valor: el pagador puede volver a intentar. */
    data object NoAprobado : EstadoPago

    data object NoDisponible : EstadoPago
}

/** Pasarela del hospital (1cero1). El pago ocurre en la página de la pasarela, nunca en el portal. */
interface PasarelaPagos {
    fun iniciar(factura: CodigoFactura, cita: CitaId, copago: Copago, pagador: Pagador): InicioPago

    fun consultar(intento: IntentoPago): EstadoPago
}
