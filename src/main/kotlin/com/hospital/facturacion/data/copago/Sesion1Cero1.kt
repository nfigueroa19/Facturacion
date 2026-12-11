package com.hospital.facturacion.data.copago

import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import org.slf4j.Logger
import java.net.http.HttpClient
import java.net.http.HttpRequest.BodyPublishers
import java.time.Clock
import java.time.Duration
import java.time.Instant

/** Token Bearer de 1cero1. `renovar` pide uno nuevo aunque el guardado no haya vencido, por ejemplo tras un 401. */
fun interface TokenPasarela {
    fun token(renovar: Boolean): String?
}

// El token dura 5 minutos según el PDF; se renueva un minuto antes para no enviarlo vencido.
private val VIGENCIA_TOKEN = Duration.ofMinutes(4)

/** `POST Login/authenticate`. El registro guarda solo el código HTTP, nunca las credenciales ni el token. */
class Sesion1Cero1(
    private val entidad: Entidad1Cero1,
    private val credenciales: Credenciales1Cero1,
    private val http: HttpClient,
    private val reloj: Clock,
    private val registro: Logger,
) : TokenPasarela {
    private var vigente: TokenVigente? = null

    @Synchronized
    override fun token(renovar: Boolean): String? {
        val actual = vigente
        if (!renovar && actual != null && reloj.instant().isBefore(actual.vence)) return actual.valor
        return autenticar()?.also { vigente = TokenVigente(it, reloj.instant().plus(VIGENCIA_TOKEN)) }
    }

    private fun autenticar(): String? {
        val cuerpo = buildJsonObject {
            put("Username", credenciales.usuario)
            put("Password", credenciales.clave)
        }
        val peticion = peticion1Cero1("${entidad.base}Login/authenticate").header("Content-Type", "application/json")
            .POST(BodyPublishers.ofString(cuerpo.toString())).build()
        val respuesta = http.enviar1Cero1(peticion, registro) ?: return null
        if (respuesta.statusCode() == 200) return tokenDe(respuesta.body())
        registro.warn("1cero1 rechazó la autenticación: {}", respuesta.statusCode())
        return null
    }
}

private class TokenVigente(val valor: String, val vence: Instant)

// El PDF dice que la respuesta trae `Token`; también se acepta el token como texto JSON o sin comillas.
private fun tokenDe(cuerpo: String): String? = when (val json = leerJson(cuerpo)) {
    is JsonObject -> json.campo("token")
    is JsonPrimitive -> json.content
    else -> cuerpo.trim().takeIf { it.isNotEmpty() && it.none(Char::isWhitespace) }
}?.takeIf(String::isNotBlank)
