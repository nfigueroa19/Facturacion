package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.copago.CodigoFactura
import kotlinx.serialization.json.JsonObject
import org.slf4j.Logger
import java.net.URLEncoder
import java.net.http.HttpClient
import java.net.http.HttpRequest
import java.net.http.HttpRequest.BodyPublishers
import kotlin.text.Charsets.UTF_8

sealed interface Lectura1Cero1 {
    data class Datos(val json: JsonObject) : Lectura1Cero1

    /** 404, o 200 sin un objeto: 1cero1 no conoce la transacción. */
    data object NoExiste : Lectura1Cero1

    /** 1cero1 no respondió, rechazó el token dos veces o respondió algo que no es JSON. */
    data object Falla : Lectura1Cero1
}

interface Transacciones1Cero1 {
    fun crear(transaccion: JsonObject): Lectura1Cero1

    fun consultar(factura: CodigoFactura): Lectura1Cero1
}

/** `POST transaction/InsertTransaction` y `GET transaction`. Ante un 401 renueva el token y repite una vez. */
class Cliente1Cero1(
    private val entidad: Entidad1Cero1,
    private val sesion: TokenPasarela,
    private val http: HttpClient,
    private val registro: Logger,
) : Transacciones1Cero1 {
    override fun crear(transaccion: JsonObject) = autorizado {
        peticion1Cero1("${entidad.base}transaction/InsertTransaction").header("Content-Type", "application/json")
            .POST(BodyPublishers.ofString(transaccion.toString()))
    }

    override fun consultar(factura: CodigoFactura) = autorizado {
        val parametros = mapOf("CodigoEntidad" to entidad.codigoEntidad, "Factura" to factura.valor, "IDImpuesto" to "${entidad.tramite}")
        peticion1Cero1("${entidad.base}transaction?" + parametros.entries.joinToString("&") { "${it.key}=${URLEncoder.encode(it.value, UTF_8)}" }).GET()
    }

    private fun autorizado(armar: () -> HttpRequest.Builder): Lectura1Cero1 {
        for (renovar in listOf(false, true)) {
            val token = sesion.token(renovar) ?: return Lectura1Cero1.Falla
            val respuesta = http.enviar1Cero1(armar().header("Authorization", "Bearer $token").build(), registro) ?: return Lectura1Cero1.Falla
            when (respuesta.statusCode()) {
                200 -> return lecturaDe(respuesta.body())
                401 -> continue
                404 -> return Lectura1Cero1.NoExiste
                else -> return Lectura1Cero1.Falla.also { registro.warn("1cero1 respondió {}", respuesta.statusCode()) }
            }
        }
        return Lectura1Cero1.Falla.also { registro.warn("1cero1 rechazó el token renovado") }
    }
}

private fun lecturaDe(cuerpo: String): Lectura1Cero1 {
    val json = leerJson(cuerpo) ?: return Lectura1Cero1.Falla
    return json.objeto()?.let(Lectura1Cero1::Datos) ?: Lectura1Cero1.NoExiste
}
