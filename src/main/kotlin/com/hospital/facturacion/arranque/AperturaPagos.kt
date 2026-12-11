package com.hospital.facturacion.arranque

import com.hospital.facturacion.data.copago.Cliente1Cero1
import com.hospital.facturacion.data.copago.Credenciales1Cero1
import com.hospital.facturacion.data.copago.Entidad1Cero1
import com.hospital.facturacion.data.copago.Pasarela1Cero1
import com.hospital.facturacion.data.copago.PasarelaNoConfigurada
import com.hospital.facturacion.data.copago.Sesion1Cero1
import com.hospital.facturacion.data.secretos.FuenteSecretos
import com.hospital.facturacion.domain.copago.PasarelaPagos
import org.slf4j.Logger
import java.net.http.HttpClient
import java.time.Clock

const val ALIAS_1CERO1_USUARIO = "pagos1cero1.usuario"
const val ALIAS_1CERO1_CLAVE = "pagos1cero1.clave"

/** Sin las credenciales en el almacén el pago en línea no está disponible y el paciente paga en ventanilla (RN-10). */
fun abrirPasarelaCopago(pagos: ConfiguracionPagos, secretos: FuenteSecretos?, http: HttpClient, reloj: Clock, registro: Logger): PasarelaPagos {
    val usuario = secretos.textoOpcional(ALIAS_1CERO1_USUARIO)
    val clave = secretos.textoOpcional(ALIAS_1CERO1_CLAVE)
    if (usuario == null || clave == null) {
        registro.warn("Sin {} y {}: el pago en línea del copago no está disponible", ALIAS_1CERO1_USUARIO, ALIAS_1CERO1_CLAVE)
        return PasarelaNoConfigurada
    }
    val entidad = Entidad1Cero1(pagos.base1Cero1, pagos.codigoEntidad, pagos.tramiteCopago)
    registro.warn("Pagos por 1cero1 en {}, trámite {}: no hay ambiente de pruebas y cada pago mueve dinero real", entidad.base, entidad.tramite)
    val sesion = Sesion1Cero1(entidad, Credenciales1Cero1(usuario, clave), http, reloj, registro)
    return Pasarela1Cero1(entidad, Cliente1Cero1(entidad, sesion, http, registro), registro)
}
