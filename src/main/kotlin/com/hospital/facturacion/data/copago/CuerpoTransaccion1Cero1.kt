package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.Pagador
import com.hospital.facturacion.domain.copago.TipoDocumentoPagador
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import kotlinx.serialization.json.putJsonObject
import java.math.BigDecimal

// Anexos del PDF: `FuentePago` 1 es portal web y `TipoImplementacion` 1 es integración por Web Services.
private const val FUENTE_PORTAL_WEB = 1
private const val IMPLEMENTACION_WEB_SERVICES = 1

private val CODIGO_DOCUMENTO = mapOf(
    TipoDocumentoPagador.CEDULA_CIUDADANIA to 1,
    TipoDocumentoPagador.NIT to 2,
    TipoDocumentoPagador.CEDULA_EXTRANJERIA to 3,
)

/** Objeto `Transaction` de `InsertTransaction`. `Referencia` lleva la cita para ubicar el pago en los reportes de 1cero1. */
internal fun cuerpoTransaccion(entidad: Entidad1Cero1, factura: CodigoFactura, cita: CitaId, copago: Copago, pagador: Pagador): JsonObject =
    buildJsonObject {
        put("Referencia", cita.valor.take(30))
        put("Factura", factura.valor)
        put("Total", BigDecimal(copago.valorPesos).setScale(2))
        put("CodigoEntidad", entidad.codigoEntidad)
        put("IDImpuesto", entidad.tramite)
        put("FuentePago", FUENTE_PORTAL_WEB)
        put("TipoImplementacion", IMPLEMENTACION_WEB_SERVICES)
        putJsonObject("Pagador") {
            put("TipoDocumento", CODIGO_DOCUMENTO.getValue(pagador.tipoDocumento))
            put("Identificacion", pagador.identificacion)
            put("Nombre", pagador.nombre)
            put("Email", pagador.email)
            put("Telefono", pagador.telefono)
        }
    }
