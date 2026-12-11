package com.hospital.facturacion.domain.copago

/**
 * Tipos de documento que admite la pasarela de 1cero1. En PSE paga el titular de la cuenta del banco, un adulto,
 * aunque el paciente sea menor: por eso no hay tarjeta de identidad ni registro civil.
 */
enum class TipoDocumentoPagador { CEDULA_CIUDADANIA, NIT, CEDULA_EXTRANJERIA }

enum class CampoPagador { IDENTIFICACION, NOMBRE, EMAIL, TELEFONO }

/** Quien paga el copago, que puede no ser el paciente. Los límites de longitud son los de la pasarela. */
data class Pagador(
    val tipoDocumento: TipoDocumentoPagador,
    val identificacion: String,
    val nombre: String,
    val email: String,
    val telefono: String,
) {
    fun errores(): Set<CampoPagador> = buildSet {
        if (!IDENTIFICACION.matches(identificacion)) add(CampoPagador.IDENTIFICACION)
        if (nombre.isBlank() || nombre.length > 100) add(CampoPagador.NOMBRE)
        if (email.length > 50 || !EMAIL.matches(email)) add(CampoPagador.EMAIL)
        if (!TELEFONO.matches(telefono)) add(CampoPagador.TELEFONO)
    }

    private companion object {
        val IDENTIFICACION = Regex("[0-9]{3,20}")
        val EMAIL = Regex("[^\\s@]+@[^\\s@]+\\.[^\\s@]+")
        val TELEFONO = Regex("[0-9]{7,20}")
    }
}
