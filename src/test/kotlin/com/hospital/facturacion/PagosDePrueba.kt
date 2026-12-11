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

fun facturaDePrueba(valor: String = "HSLVPRUEBA0001") = requireNotNull(CodigoFactura.de(valor))

fun intentoDePrueba(factura: String = "HSLVPRUEBA0001", cita: CitaId = citaIdDePrueba, url: String = "https://pasarela.test/$factura") =
    IntentoPago(facturaDePrueba(factura), cita, Copago(5000), url, relojDePrueba.instant())

/** Pasarela que responde el estado configurado y guarda los cobros que se le pidieron. */
class PasarelaDePrueba(var estado: EstadoPago = EstadoPago.NoAprobado, var inicio: InicioPago = InicioPago.Iniciado("https://pasarela.test/nueva")) :
    PasarelaPagos {
    val cobros = mutableListOf<Pair<CodigoFactura, Pagador>>()
    val consultas = mutableListOf<CodigoFactura>()

    override fun iniciar(factura: CodigoFactura, cita: CitaId, copago: Copago, pagador: Pagador): InicioPago = inicio.also { cobros += factura to pagador }

    override fun consultar(intento: IntentoPago): EstadoPago = estado.also { consultas += intento.factura }
}
