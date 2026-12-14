package com.hospital.facturacion.data.copago

import java.security.SecureRandom
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class GeneradorFacturaAleatorioTest {
    @Test
    fun `genera 18 digitos con el prefijo 4758 y distintos entre si`() {
        val generador = GeneradorFacturaAleatorio(SecureRandom())
        val codigos = List(200) { generador.nuevo().valor }
        assertTrue(codigos.all { it.length == 18 && it.all(Char::isDigit) && it.startsWith("4758") })
        assertEquals(codigos.size, codigos.toSet().size)
    }
}
