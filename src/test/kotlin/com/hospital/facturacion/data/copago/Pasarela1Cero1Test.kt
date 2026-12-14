package com.hospital.facturacion.data.copago

import com.hospital.facturacion.citaIdDePrueba
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.InicioPago
import com.hospital.facturacion.facturaDePrueba
import com.hospital.facturacion.intentoDePrueba
import com.hospital.facturacion.pagadorDePrueba
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.jsonObject
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import java.lang.reflect.Proxy
import kotlin.test.Test
import kotlin.test.assertEquals

/** Responde lo configurado y guarda el cuerpo de cada transacción creada. */
private class TransaccionesDePrueba(var creacion: Lectura1Cero1 = Lectura1Cero1.Falla, var consulta: Lectura1Cero1 = Lectura1Cero1.Falla) :
    Transacciones1Cero1 {
    val creadas = mutableListOf<JsonObject>()

    override fun crear(transaccion: JsonObject) = creacion.also { creadas += transaccion }

    override fun consultar(factura: CodigoFactura) = consulta
}

private fun json(texto: String) = Lectura1Cero1.Datos(Json.parseToJsonElement(texto).jsonObject)

private fun pasarela(transacciones: Transacciones1Cero1) =
    Pasarela1Cero1(Entidad1Cero1("https://1cero1.test/api/", "891501676", 802), transacciones, LoggerFactory.getLogger("prueba"))

class Pasarela1Cero1Test {
    @Test
    fun `crea la transaccion con los campos y codigos del PDF y entrega la URL https`() {
        val transacciones = TransaccionesDePrueba(creacion = json("""{"Código":1,"URL":"https://www.1cero1pay.com/pago/x","Mensaje":"OK"}"""))
        val inicio = pasarela(transacciones).iniciar(facturaDePrueba(), citaIdDePrueba, Copago(5000), pagadorDePrueba)
        assertEquals(InicioPago.Iniciado("https://www.1cero1pay.com/pago/x"), inicio)
        val esperado = """{"Referencia":"cita-1","Factura":"HSLVPRUEBA0001","Total":5000.00,"CodigoEntidad":"891501676","IDImpuesto":802,""" +
            """"FuentePago":1,"TipoImplementacion":1,"Pagador":{"TipoDocumento":1,"Identificacion":"1000000001","Nombre":"Pagador de prueba",""" +
            """"Email":"pagador@example.com","Telefono":"3000000000"}}"""
        assertEquals(esperado, transacciones.creadas.single().toString())
    }

    @Test
    fun `sin URL, con otro esquema o sin respuesta la pagina de pago no esta disponible`() {
        listOf("""{"Código":2,"Mensaje":"Error"}""", """{"url":"javascript:alert(1)"}""", """{"URL":"http://inseguro.test/x"}""").forEach {
            assertEquals(InicioPago.NoDisponible, pasarela(TransaccionesDePrueba(creacion = json(it))).iniciar(facturaDePrueba(), citaIdDePrueba, Copago(5000), pagadorDePrueba))
        }
        assertEquals(InicioPago.NoDisponible, pasarela(TransaccionesDePrueba()).iniciar(facturaDePrueba(), citaIdDePrueba, Copago(5000), pagadorDePrueba))
    }
}

/** Logger que guarda los argumentos de cada `warn(formato, a, b)`. */
private fun registroQueGuarda(avisos: MutableList<List<Any?>>) =
    Proxy.newProxyInstance(Logger::class.java.classLoader, arrayOf(Logger::class.java)) { _, metodo, args ->
        if (metodo.name == "warn") avisos += args.drop(1)
        null
    } as Logger

class Pasarela1Cero1RegistroTest {
    @Test
    fun `al rechazar la transaccion registra el codigo y el mensaje de 1cero1 recortado`() {
        val avisos = mutableListOf<List<Any?>>()
        val entidad = Entidad1Cero1("https://1cero1.test/api/", "891501676", 802)
        val transacciones = TransaccionesDePrueba(creacion = json("""{"Código":101,"Mensaje":"${"x".repeat(300)}"}"""))
        Pasarela1Cero1(entidad, transacciones, registroQueGuarda(avisos)).iniciar(facturaDePrueba(), citaIdDePrueba, Copago(5000), pagadorDePrueba)
        assertEquals(listOf<List<Any?>>(listOf("101", "x".repeat(200))), avisos)
    }
}

class Pasarela1Cero1ConsultaTest {
    private fun consultar(respuesta: Lectura1Cero1) = pasarela(TransaccionesDePrueba(consulta = respuesta)).consultar(intentoDePrueba())

    private fun transaccion(estado: String, factura: String = "HSLVPRUEBA0001", total: String = "5000.00", cus: String = "CUS-9") =
        json("""{"factura":"$factura","total":$total,"estadoTransaccion":"$estado","cus":"$cus"}""")

    @Test
    fun `traduce cada estado del PDF sin importar mayusculas en los nombres`() {
        assertEquals(EstadoPago.Aprobado("CUS-9"), consultar(transaccion("APROBADA")))
        assertEquals(EstadoPago.Aprobado("HSLVPRUEBA0001"), consultar(transaccion("APROBADA", cus = "")))
        assertEquals(EstadoPago.SinIniciar, consultar(transaccion("COMENZADA")))
        assertEquals(EstadoPago.EnCurso, consultar(transaccion("PENDIENTE")))
        assertEquals(EstadoPago.NoAprobado, consultar(transaccion("FALLIDA")))
        assertEquals(EstadoPago.NoAprobado, consultar(transaccion("RECHAZADA")))
        assertEquals(EstadoPago.NoDisponible, consultar(transaccion("DESCONOCIDO")))
    }

    @Test
    fun `no da por pagada otra factura ni otro valor y distingue inexistente de caida`() {
        assertEquals(EstadoPago.NoAprobado, consultar(transaccion("APROBADA", factura = "HSLVOTRA00000001")))
        assertEquals(EstadoPago.NoAprobado, consultar(transaccion("APROBADA", total = "4999.99")))
        assertEquals(EstadoPago.Aprobado("CUS-9"), consultar(transaccion("APROBADA", total = "5000")))
        assertEquals(EstadoPago.NoAprobado, consultar(Lectura1Cero1.NoExiste))
        assertEquals(EstadoPago.NoDisponible, consultar(Lectura1Cero1.Falla))
    }
}
