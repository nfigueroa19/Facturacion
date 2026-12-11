package com.hospital.facturacion.data.copago

import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import org.slf4j.Logger
import java.io.IOException
import java.net.URI
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpResponse
import java.net.http.HttpResponse.BodyHandlers
import java.text.Normalizer
import java.time.Duration

/**
 * Hospital ante la pasarela de 1cero1. `base` termina en `/api/`; `codigoEntidad` es el NIT y `tramite` el código del
 * trámite con recaudo (`IDImpuesto`). Ninguno es secreto.
 */
data class Entidad1Cero1(val base: String, val codigoEntidad: String, val tramite: Int)

/** Usuario y contraseña que 1cero1 entregó al hospital. Se envían tal como llegaron; el PDF no pide cifrarlos. */
class Credenciales1Cero1(val usuario: String, val clave: String) {
    override fun toString() = "Credenciales1Cero1(****)"
}

internal fun peticion1Cero1(uri: String): HttpRequest.Builder =
    HttpRequest.newBuilder(URI.create(uri)).timeout(Duration.ofSeconds(20)).header("Accept", "application/json")

/** Null si 1cero1 no respondió; el registro guarda solo el tipo de falla. */
internal fun HttpClient.enviar1Cero1(peticion: HttpRequest, registro: Logger): HttpResponse<String>? = try {
    send(peticion, BodyHandlers.ofString())
} catch (e: IOException) {
    registro.warn("1cero1 no respondió: {}", e.javaClass.simpleName)
    null
}

internal fun leerJson(cuerpo: String): JsonElement? = try {
    Json.parseToJsonElement(cuerpo)
} catch (e: IllegalArgumentException) {
    null
}

/** La consulta puede llegar como objeto o como lista de un elemento; el PDF no lo aclara. */
internal fun JsonElement.objeto(): JsonObject? = when (this) {
    is JsonObject -> this
    is JsonArray -> firstOrNull()?.objeto()
    else -> null
}

/**
 * Valor de un campo sin distinguir mayúsculas ni tildes: el PDF escribe `Código` y `EstadoTransaccion`, y un servicio
 * .NET puede responder en PascalCase o camelCase.
 */
internal fun JsonObject.campo(nombre: String): String? {
    val buscado = normalizar(nombre)
    return when (val valor = entries.firstOrNull { normalizar(it.key) == buscado }?.value) {
        is JsonNull, null -> null
        is JsonPrimitive -> valor.content
        else -> null
    }
}

private val TILDES = Regex("\\p{M}")

private fun normalizar(texto: String) = TILDES.replace(Normalizer.normalize(texto, Normalizer.Form.NFD), "").lowercase()
