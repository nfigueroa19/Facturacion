package com.hospital.facturacion.service.copago

import com.hospital.facturacion.PasarelaDePrueba
import com.hospital.facturacion.citaIdDePrueba
import com.hospital.facturacion.data.copago.IntentosPagoMemoria
import com.hospital.facturacion.data.copago.PagosCopagoMemoria
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.domain.copago.PagoCopago
import com.hospital.facturacion.intentoDePrueba
import com.hospital.facturacion.relojDePrueba
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

/** Memoria y pasarela de prueba compartidas por las dos clases; cada prueba crea las suyas. */
private class EscenarioConciliacion {
    val pagos = PagosCopagoMemoria()
    val intentos = IntentosPagoMemoria()
    val pasarela = PasarelaDePrueba()
    val conciliar = ConciliarPagoCopago(pagos, intentos, pasarela, relojDePrueba)
}

class ConciliarPagoCopagoTest {
    private val escenario = EscenarioConciliacion()
    private val pagos = escenario.pagos
    private val intentos = escenario.intentos
    private val pasarela = escenario.pasarela
    private val conciliar = escenario.conciliar

    @Test
    fun `sin intentos no consulta la pasarela`() {
        assertEquals(SituacionPago.SinPago, conciliar.ejecutar(citaIdDePrueba))
        assertEquals(emptyList(), pasarela.consultas)
    }

    @Test
    fun `registra el pago aprobado del ultimo intento y despues no vuelve a consultar`() {
        intentos.guardar(intentoDePrueba("HSLVANTERIOR0001").copy(fecha = relojDePrueba.instant().minusSeconds(60)))
        intentos.guardar(intentoDePrueba())
        pasarela.estado = EstadoPago.Aprobado("CUS-1")
        val pago = PagoCopago("CUS-1", Copago(5000), relojDePrueba.instant())
        assertEquals(SituacionPago.Pagado(pago), conciliar.ejecutar(citaIdDePrueba))
        assertEquals(pago, pagos.buscar(citaIdDePrueba))
        conciliar.ejecutar(citaIdDePrueba)
        assertEquals(listOf(intentoDePrueba().factura), pasarela.consultas)
    }
}

class ConciliarPagoCopagoEstadosTest {
    private val escenario = EscenarioConciliacion()

    @Test
    fun `traduce los estados que no son pago sin registrar nada`() {
        val intento = intentoDePrueba().also(escenario.intentos::guardar)
        mapOf(
            EstadoPago.SinIniciar to SituacionPago.PorPagar(intento),
            EstadoPago.EnCurso to SituacionPago.EnCurso,
            EstadoPago.NoAprobado to SituacionPago.SinPago,
            EstadoPago.NoDisponible to SituacionPago.NoDisponible,
        ).forEach { (estado, situacion) ->
            escenario.pasarela.estado = estado
            assertEquals(situacion, escenario.conciliar.ejecutar(citaIdDePrueba))
        }
        assertNull(escenario.pagos.buscar(citaIdDePrueba))
    }
}
