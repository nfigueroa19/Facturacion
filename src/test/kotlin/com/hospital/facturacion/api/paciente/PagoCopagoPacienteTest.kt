package com.hospital.facturacion.api.paciente

import com.hospital.facturacion.COMERCIO_WOMPI
import com.hospital.facturacion.WompiDePrueba
import com.hospital.facturacion.arranque.ALIAS_WOMPI_EVENTOS
import com.hospital.facturacion.arranque.campo
import com.hospital.facturacion.arranque.enviar
import com.hospital.facturacion.arranque.probarModulo
import com.hospital.facturacion.arranque.radicarSolicitudCompleta
import com.hospital.facturacion.arranque.subirPdf
import com.hospital.facturacion.arranque.tokenPaciente
import com.hospital.facturacion.eventoWompi
import com.hospital.facturacion.transaccionWompi
import io.ktor.client.HttpClient
import io.ktor.client.request.bearerAuth
import io.ktor.client.request.get
import io.ktor.client.statement.bodyAsText
import io.ktor.http.HttpStatusCode
import io.ktor.server.testing.ApplicationTestBuilder
import org.junit.jupiter.api.io.TempDir
import java.nio.file.Path
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

private const val EVENTOS = "/api/pasarela/wompi/eventos"
private const val SECRETO = "test_events_prueba"

/** El pago solo queda registrado por el aviso firmado de Wompi; el navegador no puede darlo por pagado. */
class PagoCopagoPacienteTest {
    @TempDir
    lateinit var temporal: Path

    private fun conEventos(bloque: suspend ApplicationTestBuilder.(WompiDePrueba) -> Unit) = WompiDePrueba().use { wompi ->
        val configuracion = mapOf("prefactura.pagos.baseWompi" to wompi.base)
        probarModulo(temporal, configuracionExtra = configuracion, secretosExtra = mapOf(ALIAS_WOMPI_EVENTOS to SECRETO)) { bloque(wompi) }
    }

    private suspend fun HttpClient.prefactura(token: String) = get("/api/paciente/prefactura") { bearerAuth(token) }

    @Test
    fun `registra el pago del aviso aprobado una sola vez, radica y no admite cambios mientras esta en revision`() = conEventos { wompi ->
        wompi.responder("/v1/merchants/info", 200, COMERCIO_WOMPI)
        val token = client.tokenPaciente()
        val referencia = client.enviar("/api/paciente/copago/checkout", "", token).campo("referencia")
        wompi.responder("/v1/transactions/tx-1", 200, transaccionWompi("tx-1", "DECLINED", referencia))
        wompi.responder("/v1/transactions/tx-2", 200, transaccionWompi("tx-2", "APPROVED", referencia))
        assertEquals(HttpStatusCode.OK, client.enviar(EVENTOS, eventoWompi(SECRETO, "tx-1", "DECLINED", referencia)).status)
        assertEquals(HttpStatusCode.Unauthorized, client.enviar(EVENTOS, eventoWompi("test_events_otro", "tx-2", "APPROVED", referencia)).status)
        assertTrue(client.prefactura(token).bodyAsText().contains(""""pago":null"""))
        repeat(2) { assertEquals(HttpStatusCode.OK, client.enviar(EVENTOS, eventoWompi(SECRETO, "tx-2", "APPROVED", referencia)).status) }
        assertTrue(client.prefactura(token).bodyAsText().contains(""""referencia":"tx-2""""))
        assertEquals(HttpStatusCode.NotFound, client.enviar("/api/paciente/copago", """{"token":"tx-2"}""", token).status)
        assertEquals("PF-000001", client.radicarSolicitudCompleta(token))
        val prefactura = client.prefactura(token)
        assertTrue(prefactura.bodyAsText().contains(""""estado":"EN_REVISION""""))
        assertEquals("no-store", prefactura.headers["Cache-Control"])
        assertEquals(HttpStatusCode.Conflict, client.subirPdf("AUTORIZACION", "%PDF-1.7", token).status)
        assertEquals(HttpStatusCode.Conflict, client.enviar("/api/paciente/copago/checkout", "", token).status)
    }

    @Test
    fun `pide a Wompi reintentar el aviso si no responde al verificar la transaccion`() = conEventos { wompi ->
        wompi.responder("/v1/merchants/info", 200, COMERCIO_WOMPI)
        val referencia = client.enviar("/api/paciente/copago/checkout", "", client.tokenPaciente()).campo("referencia")
        wompi.responder("/v1/transactions/tx-1", 500, "")
        assertEquals(HttpStatusCode.ServiceUnavailable, client.enviar(EVENTOS, eventoWompi(SECRETO, "tx-1", "APPROVED", referencia)).status)
    }

    @Test
    fun `sin secreto de eventos rechaza todos los avisos`() = conWompi(temporal) {
        assertEquals(HttpStatusCode.Unauthorized, client.enviar(EVENTOS, eventoWompi(SECRETO, "tx-1", "APPROVED", "cita-1_a1")).status)
    }
}
