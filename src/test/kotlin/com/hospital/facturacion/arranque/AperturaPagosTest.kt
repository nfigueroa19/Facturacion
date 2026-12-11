package com.hospital.facturacion.arranque

import com.hospital.facturacion.data.copago.Pasarela1Cero1
import com.hospital.facturacion.data.copago.PasarelaNoConfigurada
import com.hospital.facturacion.data.secretos.FuenteSecretos
import com.hospital.facturacion.data.secretos.Secreto
import org.slf4j.LoggerFactory
import java.net.http.HttpClient
import java.time.Clock
import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertIs
import kotlin.test.assertSame

class AperturaPagosTest {
    private val configuracion = ConfiguracionPagos("https://1cero1.test/api/", "891501676", 802, Duration.ofMinutes(2), Duration.ofHours(72))

    private fun abrir(secretos: Map<String, String>?) =
        abrirPasarelaCopago(configuracion, secretos?.let(::FuenteEnMemoria), HttpClient.newHttpClient(), Clock.systemUTC(), LoggerFactory.getLogger(javaClass))

    @Test
    fun `usa 1cero1 con usuario y clave en el almacen`() {
        assertIs<Pasarela1Cero1>(abrir(mapOf(ALIAS_1CERO1_USUARIO to "usuario", ALIAS_1CERO1_CLAVE to "clave")))
    }

    @Test
    fun `sin almacen o sin alguno de los dos alias el pago en linea no esta disponible`() {
        assertSame(PasarelaNoConfigurada, abrir(null))
        assertSame(PasarelaNoConfigurada, abrir(mapOf(ALIAS_1CERO1_USUARIO to "usuario")))
    }
}

private class FuenteEnMemoria(private val valores: Map<String, String>) : FuenteSecretos {
    override fun aliases() = valores.keys

    override fun leer(alias: String) = valores[alias]?.let { Secreto(it.toCharArray()) }
}
