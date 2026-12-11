package com.hospital.facturacion.data.copago

import com.hospital.facturacion.data.postgres.consultar
import com.hospital.facturacion.data.postgres.ejecutar
import com.hospital.facturacion.data.postgres.instante
import com.hospital.facturacion.data.postgres.utc
import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.copago.IntentosPago
import java.sql.ResultSet
import java.time.Instant
import javax.sql.DataSource

private const val COLUMNAS = "factura, cita, valor_pesos, url, fecha"

class IntentosPagoPostgres(private val fuente: DataSource) : IntentosPago {
    override fun guardar(intento: IntentoPago) {
        fuente.ejecutar(
            "INSERT INTO intento_pago ($COLUMNAS) VALUES (?, ?, ?, ?, ?)",
            intento.factura.valor, intento.cita.valor, intento.copago.valorPesos, intento.url, intento.fecha.utc(),
        )
    }

    override fun ultimo(cita: CitaId): IntentoPago? =
        fuente.consultar("SELECT $COLUMNAS FROM intento_pago WHERE cita = ? ORDER BY fecha DESC LIMIT 1", cita.valor, fila = ::intentoDe).singleOrNull()

    override fun desde(instante: Instant): List<IntentoPago> =
        fuente.consultar("SELECT $COLUMNAS FROM intento_pago WHERE fecha > ?", instante.utc(), fila = ::intentoDe)
}

private fun intentoDe(fila: ResultSet) = IntentoPago(
    factura = requireNotNull(CodigoFactura.de(fila.getString("factura"))),
    cita = requireNotNull(CitaId.de(fila.getString("cita"))),
    copago = Copago(fila.getLong("valor_pesos")),
    url = fila.getString("url"),
    fecha = requireNotNull(fila.instante("fecha")),
)
