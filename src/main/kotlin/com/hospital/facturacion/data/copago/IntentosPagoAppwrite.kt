package com.hospital.facturacion.data.copago

import com.hospital.facturacion.data.appwrite.ConsultaAppwrite
import com.hospital.facturacion.data.appwrite.TablaAppwrite
import com.hospital.facturacion.data.appwrite.fechaAppwrite
import com.hospital.facturacion.data.appwrite.idAppwrite
import com.hospital.facturacion.data.appwrite.instanteAppwrite
import com.hospital.facturacion.data.cita.BorradoPorCita
import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.IntentosPago
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import java.time.Instant

@Serializable
data class FilaIntentoPago(
    val factura: String,
    val cita: String,
    @SerialName("valor_pesos") val valorPesos: Long,
    val url: String,
    val fecha: String,
)

/** Una fila por intento en `intentos_pago`, con ID derivado de la factura. */
class IntentosPagoAppwrite(private val intentos: TablaAppwrite<FilaIntentoPago>) : IntentosPago, BorradoPorCita {
    override fun guardar(intento: IntentoPago) = intentos.guardar(
        idAppwrite(intento.factura.valor),
        FilaIntentoPago(intento.factura.valor, intento.cita.valor, intento.copago.valorPesos, intento.url, intento.fecha.fechaAppwrite()),
    )

    override fun deCita(cita: CitaId): List<IntentoPago> = filasDe(cita).map(::intentoDe).sortedByDescending(IntentoPago::fecha)

    override fun desde(instante: Instant): List<IntentoPago> =
        intentos.buscar(ConsultaAppwrite.mayorQue("fecha", instante.fechaAppwrite())).map(::intentoDe)

    override fun eliminar(cita: CitaId) = filasDe(cita).forEach { intentos.eliminar(idAppwrite(it.factura)) }

    private fun filasDe(cita: CitaId) = intentos.buscar(ConsultaAppwrite.igual("cita", cita.valor))
}

private fun intentoDe(fila: FilaIntentoPago) = IntentoPago(
    factura = requireNotNull(CodigoFactura.de(fila.factura)),
    cita = requireNotNull(CitaId.de(fila.cita)),
    copago = Copago(fila.valorPesos),
    url = fila.url,
    fecha = fila.fecha.instanteAppwrite(),
)
