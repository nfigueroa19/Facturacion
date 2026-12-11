package com.hospital.facturacion.domain.copago

import com.hospital.facturacion.pagadorDePrueba
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

class PagadorTest {
    @Test
    fun `acepta los datos dentro de los limites de la pasarela`() {
        assertEquals(emptySet(), pagadorDePrueba.errores())
        assertEquals(emptySet(), pagadorDePrueba.copy(nombre = "N".repeat(100), identificacion = "9".repeat(20)).errores())
    }

    @Test
    fun `rechaza cada campo fuera de formato o de longitud`() {
        val invalido = pagadorDePrueba.copy(identificacion = "12a", nombre = " ", email = "a".repeat(45) + "@x.com", telefono = "300")
        assertEquals(CampoPagador.entries.toSet(), invalido.errores())
        assertEquals(setOf(CampoPagador.NOMBRE), pagadorDePrueba.copy(nombre = "N".repeat(101)).errores())
    }

    @Test
    fun `el codigo de factura admite solo mayusculas y digitos hasta 18 caracteres`() {
        assertEquals("HSLV123", CodigoFactura.de("HSLV123")?.valor)
        assertNull(CodigoFactura.de("hslv123"))
        assertNull(CodigoFactura.de("H".repeat(19)))
        assertNull(CodigoFactura.de(""))
    }
}
