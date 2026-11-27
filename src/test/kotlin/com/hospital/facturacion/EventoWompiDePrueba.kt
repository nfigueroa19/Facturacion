package com.hospital.facturacion

import java.security.MessageDigest
import java.util.HexFormat

/** Evento `transaction.updated` como lo envía Wompi, firmado con `secreto` sobre el ID, el estado y el monto. */
fun eventoWompi(
    secreto: String,
    id: String,
    estado: String,
    referencia: String,
    tipo: String = "transaction.updated",
    mayusculas: Boolean = false,
): String {
    val montoCentavos = 500_000
    val timestamp = 1_790_000_000
    val firma = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest("$id$estado$montoCentavos$timestamp$secreto".toByteArray()))
    return """
        {"event":"$tipo","data":{"transaction":{"id":"$id","amount_in_cents":$montoCentavos,"reference":"$referencia",
        "currency":"COP","payment_method_type":"PSE","status":"$estado"}},"environment":"test",
        "signature":{"properties":["transaction.id","transaction.status","transaction.amount_in_cents"],
        "checksum":"${if (mayusculas) firma.uppercase() else firma}"},"timestamp":$timestamp,"sent_at":"2026-09-21T15:00:00.000Z"}
    """.trimIndent()
}
