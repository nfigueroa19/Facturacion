package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.InicioPago
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.Pagador
import com.hospital.facturacion.domain.copago.PasarelaPagos

/** Arranque sin credenciales de la pasarela: el portal informa que el pago en línea no está disponible. */
object PasarelaNoConfigurada : PasarelaPagos {
    override fun iniciar(factura: CodigoFactura, cita: CitaId, copago: Copago, pagador: Pagador) = InicioPago.NoDisponible

    override fun consultar(intento: IntentoPago) = EstadoPago.NoDisponible
}
