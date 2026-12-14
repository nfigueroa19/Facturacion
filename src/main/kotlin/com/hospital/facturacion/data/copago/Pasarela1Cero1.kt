package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.InicioPago
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.Pagador
import com.hospital.facturacion.domain.copago.PasarelaPagos
import kotlinx.serialization.json.JsonObject
import org.slf4j.Logger
import java.math.BigDecimal
import java.net.URI

/** Estados que devuelve `GET transaction` según el PDF de 1cero1. */
enum class EstadoTransaccion1Cero1 { APROBADA, FALLIDA, RECHAZADA, COMENZADA, PENDIENTE }

/**
 * Traduce el cobro del copago a la pasarela de 1cero1. Solo da por pagado un intento si la respuesta es de esa factura
 * y por el valor del copago, aunque 1cero1 lo haya aprobado.
 */
class Pasarela1Cero1(private val entidad: Entidad1Cero1, private val transacciones: Transacciones1Cero1, private val registro: Logger) :
    PasarelaPagos {
    override fun iniciar(factura: CodigoFactura, cita: CitaId, copago: Copago, pagador: Pagador): InicioPago {
        val datos = when (val respuesta = transacciones.crear(cuerpoTransaccion(entidad, factura, cita, copago, pagador))) {
            is Lectura1Cero1.Datos -> respuesta.json
            Lectura1Cero1.NoExiste, Lectura1Cero1.Falla -> return InicioPago.NoDisponible
        }
        val url = datos.campo("url")?.takeIf(::esPaginaSegura)
        if (url == null) registro.warn("1cero1 no entregó la página de pago, código {}, mensaje {}", datos.campo("codigo"), datos.campo("mensaje")?.take(200))
        return url?.let(InicioPago::Iniciado) ?: InicioPago.NoDisponible
    }

    override fun consultar(intento: IntentoPago): EstadoPago = when (val lectura = transacciones.consultar(intento.factura)) {
        is Lectura1Cero1.Datos -> estadoDe(lectura.json, intento)
        Lectura1Cero1.NoExiste -> EstadoPago.NoAprobado
        Lectura1Cero1.Falla -> EstadoPago.NoDisponible
    }
}

// La URL llega al navegador del paciente como enlace: solo se acepta https para no abrir otro esquema.
private fun esPaginaSegura(url: String) = runCatching { URI(url) }.getOrNull()?.let { it.scheme == "https" && it.host != null } == true

private fun estadoDe(transaccion: JsonObject, intento: IntentoPago): EstadoPago {
    val total = transaccion.campo("total")?.toBigDecimalOrNull()
    val corresponde = transaccion.campo("factura") == intento.factura.valor && total?.compareTo(BigDecimal(intento.copago.valorPesos)) == 0
    if (!corresponde) return EstadoPago.NoAprobado
    return when (EstadoTransaccion1Cero1.entries.firstOrNull { it.name == transaccion.campo("estadoTransaccion")?.uppercase() }) {
        EstadoTransaccion1Cero1.APROBADA -> EstadoPago.Aprobado(transaccion.campo("cus")?.takeIf(String::isNotBlank) ?: intento.factura.valor)
        EstadoTransaccion1Cero1.COMENZADA -> EstadoPago.SinIniciar
        EstadoTransaccion1Cero1.PENDIENTE -> EstadoPago.EnCurso
        EstadoTransaccion1Cero1.FALLIDA, EstadoTransaccion1Cero1.RECHAZADA -> EstadoPago.NoAprobado
        null -> EstadoPago.NoDisponible
    }
}
