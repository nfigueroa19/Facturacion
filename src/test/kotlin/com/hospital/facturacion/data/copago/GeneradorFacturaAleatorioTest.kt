package com.hospital.facturacion.data.copago

import java.security.SecureRandom
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertTrue

class GeneradorFacturaAleatorioTest {
    @Test
    fun `genera 18 digitos sin cero inicial y distintos entre si`() {
        val generador = GeneradorFacturaAleatorio(SecureRandom())
        val codigos = List(200) { generador.nuevo().valor }
        assertTrue(codigos.all { it.length == 18 && it.all(Char::isDigit) && it.first() != '0' })
        assertEquals(codigos.size, codigos.toSet().size)
    }
}
