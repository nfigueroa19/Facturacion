package com.hospital.facturacion.arranque

import com.hospital.facturacion.data.appwrite.ClienteAppwrite
import com.hospital.facturacion.data.appwrite.ReintentosAppwrite
import com.hospital.facturacion.data.appwrite.TablaAppwrite
import com.hospital.facturacion.data.cita.AgendaCitasAppwrite
import com.hospital.facturacion.data.cita.FilaCita
import com.hospital.facturacion.data.cita.sembrarCitas
import com.hospital.facturacion.data.comunicacion.BandejaComunicacionesAppwrite
import com.hospital.facturacion.data.comunicacion.FilaComunicacion
import com.hospital.facturacion.data.copago.FilaIntentoPago
import com.hospital.facturacion.data.copago.FilaPago
import com.hospital.facturacion.data.copago.IntentosPagoAppwrite
import com.hospital.facturacion.data.copago.PagosCopagoAppwrite
import com.hospital.facturacion.data.digiturno.GeneradorTurnosAppwrite
import com.hospital.facturacion.data.digiturno.prepararTurnos
import com.hospital.facturacion.data.facturador.ClavePbkdf2
import com.hospital.facturacion.data.facturador.DirectorioFacturadoresAppwrite
import com.hospital.facturacion.data.facturador.FilaUsuario
import com.hospital.facturacion.data.facturador.sembrarFacturadores
import com.hospital.facturacion.data.prefactura.FilaConsecutivo
import com.hospital.facturacion.data.prefactura.FilaNovedad
import com.hospital.facturacion.data.prefactura.FilaSolicitud
import com.hospital.facturacion.data.prefactura.GeneradorConsecutivoAppwrite
import com.hospital.facturacion.data.prefactura.SolicitudPrefacturaRepositorioAppwrite
import com.hospital.facturacion.data.prefactura.prepararConsecutivo
import com.hospital.facturacion.data.secretos.FuenteSecretos
import com.hospital.facturacion.data.soporte.AlmacenSoportesAppwrite
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import org.slf4j.Logger
import java.net.URI
import java.net.http.HttpClient
import java.time.Duration

const val ALIAS_APPWRITE_ENDPOINT = "appwrite.endpoint"
const val ALIAS_APPWRITE_PROYECTO = "appwrite.proyecto"
const val ALIAS_APPWRITE_CLAVE = "appwrite.clave"

/** Tablas de TablesDB y bucket de Storage de un proyecto de Appwrite. Siembra los datos de prueba al arrancar. */
fun persistenciaAppwrite(
    configuracion: ConfiguracionPersistencia,
    secretos: FuenteSecretos?,
    datos: DatosPrueba,
    tamanoMaximoSoporteBytes: Int,
    registro: Logger,
): Persistencia {
    val http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build()
    val cliente = abrirClienteAppwrite(secretos, http)
    val reintentos = ReintentosAppwrite(configuracion.intentosAppwrite, configuracion.esperaInicialAppwrite, Thread::sleep, registro)
    fun <F> tabla(nombre: String, forma: KSerializer<F>) = TablaAppwrite(cliente, configuracion.baseDatosAppwrite, nombre, forma, reintentos)
    val citas = tabla("citas", FilaCita.serializer()).also { sembrarCitas(it, datos.citas) }
    val usuarios = tabla("usuarios", FilaUsuario.serializer()).also { sembrarFacturadores(it, datos.facturadores) }
    val consecutivos = tabla("consecutivos", FilaConsecutivo.serializer()).also(::prepararConsecutivo).also(::prepararTurnos)
    val agenda = AgendaCitasAppwrite(citas)
    val solicitudes = SolicitudPrefacturaRepositorioAppwrite(tabla("solicitudes", FilaSolicitud.serializer()), tabla("novedades", FilaNovedad.serializer()), Json)
    val pagos = PagosCopagoAppwrite(tabla("pagos_copago", FilaPago.serializer()))
    val intentos = IntentosPagoAppwrite(tabla("intentos_pago", FilaIntentoPago.serializer()))
    val soportes = AlmacenSoportesAppwrite(cliente, configuracion.bucketAppwrite, tamanoMaximoSoporteBytes)
    return Persistencia(
        agenda = agenda,
        registroCitas = agenda,
        solicitudes = solicitudes,
        pagos = pagos,
        intentosPago = intentos,
        consecutivo = GeneradorConsecutivoAppwrite(consecutivos),
        facturadores = DirectorioFacturadoresAppwrite(usuarios, ClavePbkdf2()),
        soportes = soportes,
        comunicaciones = BandejaComunicacionesAppwrite(tabla("comunicaciones", FilaComunicacion.serializer())),
        turnos = GeneradorTurnosAppwrite(consecutivos),
        // La cita se borra al final: si la limpieza se interrumpe, restablecer la vuelve a encontrar por identificación.
        borrado = { cita -> listOf(solicitudes, pagos, intentos, soportes, agenda).forEach { it.eliminar(cita) } },
        cerrar = http::close,
    )
}

/** Endpoint, proyecto y clave de API salen del almacén PKCS12; la base y el bucket no son secretos y van en la configuración. */
fun abrirClienteAppwrite(secretos: FuenteSecretos?, http: HttpClient): ClienteAppwrite {
    fun valor(alias: String) = secretos.exigir(alias, "Appwrite").consumir { String(it) }
    return ClienteAppwrite(URI(valor(ALIAS_APPWRITE_ENDPOINT)), valor(ALIAS_APPWRITE_PROYECTO), valor(ALIAS_APPWRITE_CLAVE), http)
}
