package com.hospital.facturacion

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.InicioPago
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.Pagador
import com.hospital.facturacion.domain.copago.PasarelaPagos
import com.hospital.facturacion.domain.copago.TipoDocumentoPagador

val pagadorDePrueba = Pagador(TipoDocumentoPagador.CEDULA_CIUDADANIA, "1000000001", "Pagador de prueba", "pagador@example.com", "3000000000")

fun facturaDePrueba(valor: String = "100000000001") = requireNotNull(CodigoFactura.de(valor))

fun intentoDePrueba(factura: String = "100000000001", cita: CitaId = citaIdDePrueba, url: String = "https://pasarela.test/$factura") =
    IntentoPago(facturaDePrueba(factura), cita, Copago(5000), url, relojDePrueba.instant())

/** Pasarela que responde el estado configurado y guarda los cobros que se le pidieron. */
class PasarelaDePrueba(var estado: EstadoPago = EstadoPago.NoAprobado, var inicio: InicioPago = InicioPago.Iniciado("https://pasarela.test/nueva")) :
    PasarelaPagos {
    val cobros = mutableListOf<Pair<CodigoFactura, Pagador>>()
    val consultas = mutableListOf<CodigoFactura>()

    /** Estado de facturas concretas; las demás responden `estado`. */
    val estadosPorFactura = mutableMapOf<CodigoFactura, EstadoPago>()

    override fun iniciar(factura: CodigoFactura, cita: CitaId, copago: Copago, pagador: Pagador): InicioPago = inicio.also { cobros += factura to pagador }

    override fun consultar(intento: IntentoPago): EstadoPago = (estadosPorFactura[intento.factura] ?: estado).also { consultas += intento.factura }
}
