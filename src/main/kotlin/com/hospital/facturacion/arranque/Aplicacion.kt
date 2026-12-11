package com.hospital.facturacion.arranque

import com.hospital.facturacion.api.contenido.rutasContenido
import com.hospital.facturacion.api.facturador.rutasFacturador
import com.hospital.facturacion.api.paciente.rutasPaciente
import com.hospital.facturacion.api.personal.rutasPersonal
import com.hospital.facturacion.api.plataforma.instalarAutenticacion
import com.hospital.facturacion.api.plataforma.instalarPlataforma
import com.hospital.facturacion.api.pruebas.rutasPruebas
import com.hospital.facturacion.api.salud.rutasSalud
import com.hospital.facturacion.data.comunicacion.PlantillasSmsContenido
import com.hospital.facturacion.data.facturador.GeneradorHashPbkdf2
import com.hospital.facturacion.data.pruebas.facturadores
import com.hospital.facturacion.data.pruebas.leerCatalogoPruebas
import com.hospital.facturacion.service.comunicacion.NotificarPorSms
import com.hospital.facturacion.service.copago.ConciliarPagosPendientes
import io.ktor.server.application.Application
import io.ktor.server.application.ApplicationStopped
import io.ktor.server.application.log
import io.ktor.server.netty.EngineMain
import io.ktor.server.routing.routing
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.isActive
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import java.net.http.HttpClient
import java.security.SecureRandom
import java.time.Clock
import java.time.Duration

fun main(args: Array<String>) = EngineMain.main(args)

fun Application.modulo() = moduloCon(System::getenv)

/** Raíz de composición: el único lugar donde se instancian implementaciones concretas. */
fun Application.moduloCon(entorno: (String) -> String?) {
    val configuracion = environment.config.configuracionAplicacion()
    val secretos = abrirSecretos(configuracion.secretos, entorno, log)
    val reloj = Clock.system(configuracion.solicitudes.zonaHoraria)
    val aleatorio = SecureRandom()
    val catalogo = configuracion.solicitudes.catalogoPruebas?.let { leerCatalogoPruebas(it, Json) }
    val personalPruebas = catalogo?.facturadores(GeneradorHashPbkdf2(aleatorio)).orEmpty()
    val persistencia = abrirPersistencia(configuracion, secretos, reloj, personalPruebas, log)
    monitor.subscribe(ApplicationStopped) { persistencia.cerrar() }
    log.info("Persistencia en {}", configuracion.persistencia.destino)
    val contenido = ComposicionContenido(configuracion.contenido, log)
    val http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build()
    monitor.subscribe(ApplicationStopped) { http.close() }
    val canalSms = abrirCanalSms(secretos, http, log)
    val notificador = NotificarPorSms(canalSms, persistencia.comunicaciones, PlantillasSmsContenido(contenido.fuente), reloj)
    val pasarela = abrirPasarelaCopago(configuracion.pagos, secretos, http, reloj, log)
    val prefactura = ComposicionPrefactura(configuracion.solicitudes, persistencia, notificador, pasarela, reloj, aleatorio)
    conciliarPeriodicamente(prefactura.conciliarPendientes(configuracion.pagos.ventanaConciliacion), configuracion.pagos.intervaloConciliacion)
    val pruebas = catalogo?.let { abrirPruebas(it, persistencia, reloj, log) }
    instalarPlataforma(configuracion.origenesCors)
    instalarAutenticacion(prefactura.sesionesPaciente, prefactura.sesionesFacturador)
    routing {
        rutasSalud()
        rutasContenido(contenido.textos, contenido.imagenes)
        rutasPaciente(prefactura.casosPaciente())
        rutasFacturador(prefactura.casosFacturador())
        rutasPersonal(prefactura.casosPersonal())
        pruebas?.let { rutasPruebas(it) }
    }
}

// Una falla de la pasarela o de la base no detiene la conciliación: el siguiente ciclo vuelve a intentar.
private fun Application.conciliarPeriodicamente(conciliacion: ConciliarPagosPendientes, intervalo: Duration) {
    launch(Dispatchers.IO) {
        while (isActive) {
            delay(intervalo.toMillis())
            runCatching(conciliacion::ejecutar).onFailure { log.warn("Falló la conciliación de pagos: {}", it.javaClass.simpleName) }
        }
    }
}
