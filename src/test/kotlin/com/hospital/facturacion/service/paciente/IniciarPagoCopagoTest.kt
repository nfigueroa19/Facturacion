package com.hospital.facturacion.service.paciente

import com.hospital.facturacion.PasarelaDePrueba
import com.hospital.facturacion.citaConCopago
import com.hospital.facturacion.citaSinCopago
import com.hospital.facturacion.data.copago.IntentosPagoMemoria
import com.hospital.facturacion.data.copago.PagosCopagoMemoria
import com.hospital.facturacion.domain.copago.CampoPagador
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.InicioPago
import com.hospital.facturacion.domain.copago.IntentoPago
import com.hospital.facturacion.domain.prefactura.EstadoPrefactura
import com.hospital.facturacion.facturaDePrueba
import com.hospital.facturacion.intentoDePrueba
import com.hospital.facturacion.pagadorDePrueba
import com.hospital.facturacion.relojDePrueba
import com.hospital.facturacion.repositorioCon
import com.hospital.facturacion.service.copago.ConciliarPagoCopago
import com.hospital.facturacion.service.copago.CrearCobroCopago
import com.hospital.facturacion.solicitudDePrueba
import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertEquals

private class EscenarioInicio {
    val intentos = IntentosPagoMemoria()
    val pasarela = PasarelaDePrueba()

    fun iniciar(estado: EstadoPrefactura? = null) = IniciarPagoCopago(
        repositorioCon(*listOfNotNull(estado?.let(::solicitudDePrueba)).toTypedArray()),
        ConciliarPagoCopago(PagosCopagoMemoria(), intentos, pasarela, relojDePrueba, Duration.ofMinutes(30)),
        CrearCobroCopago(pasarela, intentos, { facturaDePrueba() }, relojDePrueba),
    )
}

class IniciarPagoCopagoTest {
    private val escenario = EscenarioInicio()
    private val intentos = escenario.intentos
    private val pasarela = escenario.pasarela

    private fun iniciar(estado: EstadoPrefactura? = null) = escenario.iniciar(estado)

    @Test
    fun `crea el cobro con una factura nueva, guarda el intento y entrega la pagina de pago`() {
        assertEquals(ResultadoInicioPago.Lista("https://pasarela.test/nueva"), iniciar().ejecutar(citaConCopago, pagadorDePrueba))
        assertEquals(listOf(facturaDePrueba() to pagadorDePrueba), pasarela.cobros)
        assertEquals(IntentoPago(facturaDePrueba(), citaConCopago.id, requireNotNull(citaConCopago.copago), "https://pasarela.test/nueva", relojDePrueba.instant()), intentos.deCita(citaConCopago.id).firstOrNull())
    }

    @Test
    fun `reutiliza la pagina del intento sin empezar y no cobra mientras el banco no resuelve`() {
        intentos.guardar(intentoDePrueba("100000000007"))
        pasarela.estado = EstadoPago.SinIniciar
        assertEquals(ResultadoInicioPago.Lista("https://pasarela.test/100000000007"), iniciar().ejecutar(citaConCopago, pagadorDePrueba))
        pasarela.estado = EstadoPago.EnCurso
        assertEquals(ImpedimentoPago.EnCurso, iniciar().ejecutar(citaConCopago, pagadorDePrueba))
        pasarela.estado = EstadoPago.Aprobado("CUS-1")
        assertEquals(ImpedimentoPago.YaPagado, iniciar().ejecutar(citaConCopago, pagadorDePrueba))
        assertEquals(emptyList(), pasarela.cobros)
    }
}

class IniciarPagoCopagoReintentosTest {
    private val escenario = EscenarioInicio()
    private val intentos = escenario.intentos
    private val pasarela = escenario.pasarela

    private fun iniciar(estado: EstadoPrefactura? = null) = escenario.iniciar(estado)

    @Test
    fun `tras un intento rechazado crea otro cobro`() {
        intentos.guardar(intentoDePrueba("100000000007"))
        assertEquals(ResultadoInicioPago.Lista("https://pasarela.test/nueva"), iniciar().ejecutar(citaConCopago, pagadorDePrueba))
        assertEquals(1, pasarela.cobros.size)
    }

    @Test
    fun `sin respuesta de la pasarela no guarda el intento`() {
        pasarela.inicio = InicioPago.NoDisponible
        assertEquals(ResultadoInicioPago.PasarelaNoDisponible, iniciar().ejecutar(citaConCopago, pagadorDePrueba))
        assertEquals(null, intentos.deCita(citaConCopago.id).firstOrNull())
    }

    @Test
    fun `no cobra sin copago, con la solicitud en revision ni con datos del pagador invalidos`() {
        assertEquals(ImpedimentoPago.SinCopago, iniciar().ejecutar(citaSinCopago, pagadorDePrueba))
        assertEquals(ImpedimentoPago.NoEditable, iniciar(EstadoPrefactura.EN_REVISION).ejecutar(citaConCopago, pagadorDePrueba))
        val invalido = pagadorDePrueba.copy(identificacion = "12", email = "sin-arroba")
        assertEquals(ResultadoInicioPago.DatosInvalidos(setOf(CampoPagador.IDENTIFICACION, CampoPagador.EMAIL)), iniciar().ejecutar(citaConCopago, invalido))
        assertEquals(emptyList(), pasarela.cobros)
    }
}
