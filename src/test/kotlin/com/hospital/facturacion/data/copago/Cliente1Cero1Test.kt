package com.hospital.facturacion.data.copago

import com.hospital.facturacion.CONSULTAR_1CERO1
import com.hospital.facturacion.LOGIN_1CERO1
import com.hospital.facturacion.PasarelaHttpDePrueba
import com.hospital.facturacion.facturaDePrueba
import com.hospital.facturacion.token1Cero1
import com.hospital.facturacion.transaccion1Cero1
import org.slf4j.LoggerFactory
import java.net.http.HttpClient
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.ZoneOffset
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertIs

/** Reloj que la prueba adelanta para vencer el token. */
private class RelojMovil(var ahora: Instant = Instant.parse("2026-12-11T13:00:00Z")) : Clock() {
    override fun instant() = ahora

    override fun getZone() = ZoneOffset.UTC

    override fun withZone(zona: java.time.ZoneId) = this
}

private fun cliente(api: PasarelaHttpDePrueba, reloj: Clock = RelojMovil()): Cliente1Cero1 {
    val registro = LoggerFactory.getLogger("prueba")
    val entidad = Entidad1Cero1(api.base, "891501676", 802)
    val sesion = Sesion1Cero1(entidad, Credenciales1Cero1("usuario-prueba", "clave-prueba"), HttpClient.newHttpClient(), reloj, registro)
    return Cliente1Cero1(entidad, sesion, HttpClient.newHttpClient(), registro)
}

class Cliente1Cero1Test {
    @Test
    fun `envia las credenciales tal como llegaron y consulta con el token Bearer y los parametros del PDF`() = PasarelaHttpDePrueba().use { api ->
        api.responder(LOGIN_1CERO1, token1Cero1("tok-1"))
        api.responder(CONSULTAR_1CERO1, transaccion1Cero1("HSLVPRUEBA0001", "APROBADA"))
        assertIs<Lectura1Cero1.Datos>(cliente(api).consultar(facturaDePrueba()))
        assertEquals("""{"Username":"usuario-prueba","Password":"clave-prueba"}""", api.recibidas(LOGIN_1CERO1).single().cuerpo)
        val consulta = api.recibidas(CONSULTAR_1CERO1).single()
        assertEquals("Bearer tok-1", consulta.autorizacion)
        assertEquals("/ApiPayment/api/transaction?CodigoEntidad=891501676&Factura=HSLVPRUEBA0001&IDImpuesto=802", consulta.ruta)
    }

    @Test
    fun `reutiliza el token mientras no vence y lo renueva despues de cuatro minutos`() = PasarelaHttpDePrueba().use { api ->
        val reloj = RelojMovil()
        api.responder(LOGIN_1CERO1, token1Cero1("tok-1"), token1Cero1("tok-2"))
        api.responder(CONSULTAR_1CERO1, transaccion1Cero1("HSLVPRUEBA0001", "PENDIENTE"))
        val cliente = cliente(api, reloj)
        repeat(2) { cliente.consultar(facturaDePrueba()) }
        reloj.ahora = reloj.ahora.plus(Duration.ofMinutes(4))
        cliente.consultar(facturaDePrueba())
        assertEquals(listOf("Bearer tok-1", "Bearer tok-1", "Bearer tok-2"), api.recibidas(CONSULTAR_1CERO1).map { it.autorizacion })
    }

    @Test
    fun `ante un 401 renueva el token y repite una sola vez`() = PasarelaHttpDePrueba().use { api ->
        api.responder(LOGIN_1CERO1, token1Cero1("tok-1"), token1Cero1("tok-2"))
        api.responder(CONSULTAR_1CERO1, 401 to "", transaccion1Cero1("HSLVPRUEBA0001", "APROBADA"))
        assertIs<Lectura1Cero1.Datos>(cliente(api).consultar(facturaDePrueba()))
        assertEquals(listOf("Bearer tok-1", "Bearer tok-2"), api.recibidas(CONSULTAR_1CERO1).map { it.autorizacion })
    }
}

class Cliente1Cero1FallasTest {
    @Test
    fun `distingue la transaccion inexistente de la pasarela caida o del login rechazado`() = PasarelaHttpDePrueba().use { api ->
        api.responder(LOGIN_1CERO1, token1Cero1("tok-1"))
        api.responder(CONSULTAR_1CERO1, 200 to "null")
        assertEquals(Lectura1Cero1.NoExiste, cliente(api).consultar(facturaDePrueba()))
        api.responder(CONSULTAR_1CERO1, 500 to "")
        assertEquals(Lectura1Cero1.Falla, cliente(api).consultar(facturaDePrueba()))
        api.responder(LOGIN_1CERO1, 401 to "")
        assertEquals(Lectura1Cero1.Falla, cliente(api).consultar(facturaDePrueba()))
    }

    @Test
    fun `acepta el token como texto sin objeto`() = PasarelaHttpDePrueba().use { api ->
        api.responder(LOGIN_1CERO1, 200 to "\"tok-texto\"")
        api.responder(CONSULTAR_1CERO1, 404 to "")
        assertEquals(Lectura1Cero1.NoExiste, cliente(api).consultar(facturaDePrueba()))
        assertEquals("Bearer tok-texto", api.recibidas(CONSULTAR_1CERO1).single().autorizacion)
    }
}
