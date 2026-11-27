package com.hospital.facturacion.arranque

import com.hospital.facturacion.data.copago.CheckoutWompi
import com.hospital.facturacion.data.copago.ClienteContratosWompi
import com.hospital.facturacion.data.copago.ClienteTransaccionesWompi
import com.hospital.facturacion.data.copago.CredencialesWompi
import com.hospital.facturacion.data.copago.EventosWompi
import com.hospital.facturacion.data.copago.PasarelaWompi
import com.hospital.facturacion.data.secretos.FuenteSecretos
import com.hospital.facturacion.domain.copago.CheckoutPasarela
import com.hospital.facturacion.domain.copago.LecturaNotificacion
import com.hospital.facturacion.domain.copago.NotificacionesPasarela
import com.hospital.facturacion.domain.copago.PasarelaPagos
import org.slf4j.Logger
import java.net.http.HttpClient
import java.security.SecureRandom

/** Secreto de integridad (`test_integrity_`) de un comercio propio. Opcional: el comercio de demostración no lo exige. */
const val ALIAS_WOMPI_INTEGRIDAD = "wompi.integridad"

/** Secreto de eventos (`test_events_`) con que Wompi firma lo que envía a la URL de eventos del comercio. */
const val ALIAS_WOMPI_EVENTOS = "wompi.eventos"

/** Puertos de la pasarela: el checkout del paciente, los avisos de Wompi y la verificación de cada transacción avisada. */
class PasarelaCopago(val checkout: CheckoutPasarela, val notificaciones: NotificacionesPasarela, val verificacion: PasarelaPagos)

/**
 * Wompi sandbox con la llave pública de la configuración. Detiene el arranque con llaves de producción: el piloto solo
 * maneja datos ficticios y no cobra dinero.
 */
fun abrirPasarelaCopago(pagos: ConfiguracionPagos, secretos: FuenteSecretos?, http: HttpClient, aleatorio: SecureRandom, registro: Logger): PasarelaCopago {
    val integridad = secretos.textoOpcional(ALIAS_WOMPI_INTEGRIDAD)
    val eventos = secretos.textoOpcional(ALIAS_WOMPI_EVENTOS)
    check(pagos.llavePublicaWompi.startsWith("pub_test_")) { "La llave pública de Wompi debe ser de pruebas (pub_test_)" }
    check(integridad == null || integridad.startsWith("test_integrity_")) { "El secreto de integridad de Wompi debe ser de pruebas" }
    check(eventos == null || eventos.startsWith("test_events_")) { "El secreto de eventos de Wompi debe ser de pruebas" }
    if (eventos == null) registro.warn("Sin {}: los avisos de Wompi se rechazan y ningún pago queda registrado", ALIAS_WOMPI_EVENTOS)
    registro.info("Pagos por Wompi sandbox en {}, {} firma de integridad", pagos.baseWompi, if (integridad == null) "sin" else "con")
    val credenciales = CredencialesWompi(pagos.llavePublicaWompi, integridad, pagos.baseWompi)
    val checkout = CheckoutWompi(credenciales, ClienteContratosWompi(credenciales, http, registro), aleatorio)
    val notificaciones = eventos?.let(::EventosWompi) ?: NotificacionesPasarela { LecturaNotificacion.FirmaInvalida }
    return PasarelaCopago(checkout, notificaciones, PasarelaWompi(ClienteTransaccionesWompi(credenciales, http, registro)))
}
