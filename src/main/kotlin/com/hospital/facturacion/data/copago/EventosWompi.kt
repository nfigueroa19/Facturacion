package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.copago.LecturaNotificacion
import com.hospital.facturacion.domain.copago.NotificacionPago
import com.hospital.facturacion.domain.copago.NotificacionesPasarela
import com.hospital.facturacion.domain.copago.TokenPago
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonArray
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.security.MessageDigest
import java.util.HexFormat

/**
 * Firma de Wompi: SHA-256 hexadecimal de los valores de `signature.properties` (rutas en `data`), el `timestamp` y el
 * secreto de eventos, en ese orden. Solo `transaction.updated` APPROVED con referencia de `CheckoutWompi` es un pago.
 */
class EventosWompi(private val secreto: String) : NotificacionesPasarela {
    override fun leer(cuerpo: String): LecturaNotificacion {
        val evento = leerEvento(cuerpo) ?: return LecturaNotificacion.FirmaInvalida
        if (!evento.firmado(secreto)) return LecturaNotificacion.FirmaInvalida
        return evento.pago()?.let(LecturaNotificacion::Pago) ?: LecturaNotificacion.SinPago
    }
}

/** Evento ya separado en lo que se firma y lo que se usa. Las propiedades firmadas ya traen su valor. */
private class EventoWompi(val tipo: String, val transaccion: JsonObject, val firmado: String, val firma: String)

private fun leerEvento(cuerpo: String): EventoWompi? = try {
    val raiz = Json.parseToJsonElement(cuerpo).jsonObject
    val datos = raiz.getValue("data").jsonObject
    val firma = raiz.getValue("signature").jsonObject
    val propiedades = firma.getValue("properties").jsonArray.map { datos.valorEn(it.jsonPrimitive.content) }
    require(propiedades.isNotEmpty())
    val firmado = propiedades.joinToString("") + raiz.getValue("timestamp").jsonPrimitive.content
    EventoWompi(raiz.texto("event"), datos.getValue("transaction").jsonObject, firmado, firma.texto("checksum"))
} catch (e: IllegalArgumentException) {
    null
} catch (e: NoSuchElementException) {
    null
}

private fun EventoWompi.firmado(secreto: String): Boolean =
    MessageDigest.isEqual(sha256("$firmado$secreto").toByteArray(), firma.lowercase().toByteArray())

private fun EventoWompi.pago(): NotificacionPago? {
    if (tipo != "transaction.updated" || transaccion.texto("status") != EstadoTransaccionWompi.APPROVED.name) return null
    val cita = CitaId.de(transaccion.texto("reference").substringBeforeLast('_', "")) ?: return null
    return TokenPago.de(transaccion.texto("id"))?.let { NotificacionPago(cita, it) }
}

private fun JsonObject.valorEn(ruta: String): String {
    val partes = ruta.split('.')
    val contenedor = partes.dropLast(1).fold(this) { objeto, parte -> objeto.getValue(parte).jsonObject }
    return contenedor.texto(partes.last())
}

private fun JsonObject.texto(campo: String) = getValue(campo).jsonPrimitive.content

private fun sha256(texto: String) = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(texto.toByteArray()))
