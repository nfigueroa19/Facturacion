package com.hospital.facturacion.api.paciente

import com.hospital.facturacion.CONSULTAR_1CERO1
import com.hospital.facturacion.CREAR_1CERO1
import com.hospital.facturacion.LOGIN_1CERO1
import com.hospital.facturacion.PasarelaHttpDePrueba
import com.hospital.facturacion.arranque.ALIAS_1CERO1_CLAVE
import com.hospital.facturacion.arranque.ALIAS_1CERO1_USUARIO
import com.hospital.facturacion.arranque.campo
import com.hospital.facturacion.arranque.enviar
import com.hospital.facturacion.arranque.probarModulo
import com.hospital.facturacion.arranque.radicarSolicitudCompleta
import com.hospital.facturacion.arranque.tokenPaciente
import com.hospital.facturacion.creada1Cero1
import com.hospital.facturacion.token1Cero1
import com.hospital.facturacion.transaccion1Cero1
import io.ktor.client.HttpClient
import io.ktor.client.request.bearerAuth
import io.ktor.client.request.get
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpStatusCode
import io.ktor.server.testing.ApplicationTestBuilder
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import org.junit.jupiter.api.io.TempDir
import java.nio.file.Path
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

private const val PAGADOR = """{"tipoDocumento":"CEDULA_CIUDADANIA","identificacion":"1000000001","nombre":"Pagador de prueba",
    "email":"pagador@example.com","telefono":"3000000000"}"""

/** Módulo completo con 1cero1 imitado localmente y credenciales de prueba en el almacén. */
internal fun con1Cero1(temporal: Path, bloque: suspend ApplicationTestBuilder.(PasarelaHttpDePrueba) -> Unit) = PasarelaHttpDePrueba().use { api ->
    api.responder(LOGIN_1CERO1, token1Cero1("tok-1"))
    val secretos = mapOf(ALIAS_1CERO1_USUARIO to "usuario-prueba", ALIAS_1CERO1_CLAVE to "clave-prueba")
    probarModulo(temporal, configuracionExtra = mapOf("prefactura.pagos.base1Cero1" to api.base), secretosExtra = secretos) { bloque(api) }
}

private suspend fun HttpClient.estadoCopago(token: String) = Json.parseToJsonElement(get("/api/paciente/copago") { bearerAuth(token) }.bodyAsText()).jsonObject

class PagoCopagoPacienteTest {
    @TempDir
    lateinit var temporal: Path

    @Test
    fun `abre el pago en 1cero1, lo registra al consultarlo aprobado y despues no cobra otra vez`() = con1Cero1(temporal) { api ->
        api.responder(CREAR_1CERO1, creada1Cero1("https://www.1cero1pay.com/pago/abc"))
        val token = client.tokenPaciente()
        assertEquals("SIN_PAGO", client.estadoCopago(token).getValue("estado").jsonPrimitive.content)
        assertEquals("https://www.1cero1pay.com/pago/abc", client.enviar("/api/paciente/copago/pago", PAGADOR, token).campo("url"))
        val factura = Json.parseToJsonElement(api.recibidas(CREAR_1CERO1).single().cuerpo).jsonObject.getValue("Factura").jsonPrimitive.content
        api.responder(CONSULTAR_1CERO1, transaccion1Cero1(factura, "PENDIENTE"))
        assertEquals("EN_CURSO", client.estadoCopago(token).getValue("estado").jsonPrimitive.content)
        assertEquals("pago-en-curso", client.enviar("/api/paciente/copago/pago", PAGADOR, token).campo("error"))
        api.responder(CONSULTAR_1CERO1, transaccion1Cero1(factura, "APROBADA", cus = "CUS-77"))
        val estado = client.estadoCopago(token)
        assertEquals("PAGADO", estado.getValue("estado").jsonPrimitive.content)
        assertEquals("CUS-77", estado.getValue("pago").jsonObject.getValue("referencia").jsonPrimitive.content)
        assertTrue(client.get("/api/paciente/prefactura") { bearerAuth(token) }.bodyAsText().contains(""""referencia":"CUS-77""""))
        assertEquals("PF-000001", client.radicarSolicitudCompleta(token))
        assertEquals(HttpStatusCode.Conflict, client.enviar("/api/paciente/copago/pago", PAGADOR, token).status)
        assertEquals(1, api.recibidas(CREAR_1CERO1).size)
    }
}

class PagoCopagoPacienteErroresTest {
    @TempDir
    lateinit var temporal: Path

    @Test
    fun `rechaza los datos del pagador invalidos sin llamar a la pasarela`() = con1Cero1(temporal) { api ->
        val respuesta = client.enviar("/api/paciente/copago/pago", PAGADOR.replace("pagador@example.com", "sin-arroba"), client.tokenPaciente())
        assertEquals(HttpStatusCode.UnprocessableEntity, respuesta.status)
        assertTrue(respuesta.bodyAsText().contains("EMAIL"))
        assertEquals(emptyList(), api.recibidas(CREAR_1CERO1))
    }

    @Test
    fun `sin respuesta de 1cero1 el pago no esta disponible`() = con1Cero1(temporal) {
        val respuesta = client.enviar("/api/paciente/copago/pago", PAGADOR, client.tokenPaciente())
        assertEquals(HttpStatusCode.ServiceUnavailable, respuesta.status)
        assertEquals("pasarela-no-disponible", respuesta.campo("error"))
    }

    @Test
    fun `sin credenciales en el almacen el pago en linea no esta disponible`() = probarModulo(temporal) {
        assertEquals(HttpStatusCode.ServiceUnavailable, client.enviar("/api/paciente/copago/pago", PAGADOR, client.tokenPaciente()).status)
    }
}
