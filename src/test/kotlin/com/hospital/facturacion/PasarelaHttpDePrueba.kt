package com.hospital.facturacion

import com.sun.net.httpserver.HttpServer
import java.net.InetSocketAddress
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.ConcurrentLinkedQueue
import java.util.concurrent.CopyOnWriteArrayList

/** Petición recibida por la imitación, con la ruta y la consulta tal como llegaron. */
data class PeticionRecibida(val metodo: String, val ruta: String, val autorizacion: String?, val cuerpo: String)

/**
 * Imitación local de la API de 1cero1. Cada `METODO /ruta` responde lo registrado; si hay varias respuestas en cola
 * las entrega en orden y repite la última. Sin respuesta registrada contesta 404.
 */
class PasarelaHttpDePrueba : AutoCloseable {
    private val respuestas = ConcurrentHashMap<String, ConcurrentLinkedQueue<Pair<Int, String>>>()
    val peticiones = CopyOnWriteArrayList<PeticionRecibida>()
    private val servidor = HttpServer.create(InetSocketAddress("127.0.0.1", 0), 0).apply {
        createContext("/") { intercambio ->
            val ruta = intercambio.requestURI.path
            val cuerpo = intercambio.requestBody.readAllBytes().decodeToString()
            peticiones += PeticionRecibida(intercambio.requestMethod, intercambio.requestURI.toString(), intercambio.requestHeaders.getFirst("Authorization"), cuerpo)
            val cola = respuestas["${intercambio.requestMethod} $ruta"]
            val (estado, salida) = (if ((cola?.size ?: 0) > 1) cola?.poll() else cola?.peek()) ?: (404 to "")
            val bytes = salida.toByteArray()
            intercambio.sendResponseHeaders(estado, if (bytes.isEmpty()) -1 else bytes.size.toLong())
            intercambio.responseBody.use { it.write(bytes) }
        }
        start()
    }

    /** Termina en `/api/`, como la base real. */
    val base = "http://127.0.0.1:${servidor.address.port}/ApiPayment/api/"

    fun responder(metodoYRuta: String, vararg respuesta: Pair<Int, String>) {
        respuestas[metodoYRuta.replace(" /", " /ApiPayment/api/")] = ConcurrentLinkedQueue(respuesta.toList())
    }

    fun recibidas(metodoYRuta: String) = peticiones.filter { "${it.metodo} ${it.ruta.substringBefore('?')}" == metodoYRuta.replace(" /", " /ApiPayment/api/") }

    override fun close() = servidor.stop(0)
}

const val LOGIN_1CERO1 = "POST /Login/authenticate"
const val CREAR_1CERO1 = "POST /transaction/InsertTransaction"
const val CONSULTAR_1CERO1 = "GET /transaction"

fun token1Cero1(token: String) = 200 to """{"Token":"$token"}"""

fun creada1Cero1(url: String = "https://www.1cero1pay.com/pago/abc") = 200 to """{"Código":1,"URL":"$url","Mensaje":"OK"}"""

fun transaccion1Cero1(factura: String, estado: String, total: String = "5000.00", cus: String = "CUS-1") =
    200 to """{"Factura":"$factura","Total":$total,"EstadoTransaccion":"$estado","CUS":"$cus","MedioPago":"PSE"}"""
