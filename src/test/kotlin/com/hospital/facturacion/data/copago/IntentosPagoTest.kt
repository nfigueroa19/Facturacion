package com.hospital.facturacion.data.copago

import com.hospital.facturacion.AppwriteDePrueba
import com.hospital.facturacion.PostgresDePrueba
import com.hospital.facturacion.citaIdDePrueba
import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.copago.IntentosPago
import com.hospital.facturacion.intentoDePrueba
import com.hospital.facturacion.relojDePrueba
import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

private val otraCita = requireNotNull(CitaId.de("otra"))

/** Mismo contrato para los tres destinos: el último intento por cita y los recientes de todas. */
private fun verificar(intentos: IntentosPago) {
    val ahora = relojDePrueba.instant()
    val antiguo = intentoDePrueba("100000000002").copy(fecha = ahora.minus(Duration.ofDays(5)))
    val reciente = intentoDePrueba("100000000003")
    val ajeno = intentoDePrueba("100000000004", otraCita).copy(fecha = ahora.minus(Duration.ofHours(1)))
    listOf(reciente, antiguo, ajeno).forEach(intentos::guardar)
    assertEquals(listOf(reciente, antiguo), intentos.deCita(citaIdDePrueba))
    assertEquals(emptyList(), intentos.deCita(requireNotNull(CitaId.de("sin-intentos"))))
    assertEquals(setOf(reciente, ajeno), intentos.desde(ahora.minus(Duration.ofDays(3))).toSet())
}

class IntentosPagoTest {
    @Test
    fun `en memoria`() = verificar(IntentosPagoMemoria())

    @Test
    fun `en PostgreSQL`() = verificar(IntentosPagoPostgres(PostgresDePrueba.baseMigrada()))

    @Test
    fun `en Appwrite, con borrado por cita para los escenarios de prueba`() = AppwriteDePrueba().use { appwrite ->
        val intentos = IntentosPagoAppwrite(appwrite.tabla("intentos_pago", FilaIntentoPago.serializer()))
        verificar(intentos)
        intentos.eliminar(citaIdDePrueba)
        assertEquals(emptyList(), intentos.deCita(citaIdDePrueba))
        assertEquals(listOf(otraCita), intentos.deCita(otraCita).map { it.cita })
    }
}
