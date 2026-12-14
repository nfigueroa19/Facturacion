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
import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNull

/** Memoria y pasarela de prueba compartidas por las dos clases; cada prueba crea las suyas. */
private class EscenarioConciliacion {
    val pagos = PagosCopagoMemoria()
    val intentos = IntentosPagoMemoria()
    val pasarela = PasarelaDePrueba()
    val conciliar = ConciliarPagoCopago(pagos, intentos, pasarela, relojDePrueba, Duration.ofMinutes(30))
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
        intentos.guardar(intentoDePrueba("100000000005").copy(fecha = relojDePrueba.instant().minusSeconds(60)))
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

private val ahora = relojDePrueba.instant()

private fun EscenarioConciliacion.intento(factura: String, hace: Duration) =
    intentoDePrueba(factura).copy(fecha = ahora.minus(hace)).also(intentos::guardar)

class ConciliarPagoCopagoVigenciaTest {
    private val escenario = EscenarioConciliacion()

    @Test
    fun `un intento sin iniciar caduca a los 30 minutos y deja abrir otro cobro`() {
        val reciente = escenario.intento("100000000001", Duration.ofMinutes(29))
        escenario.pasarela.estado = EstadoPago.SinIniciar
        assertEquals(SituacionPago.PorPagar(reciente), escenario.conciliar.ejecutar(citaIdDePrueba))
        escenario.intento("100000000002", Duration.ofMinutes(31))
        escenario.pasarela.estadosPorFactura[reciente.factura] = EstadoPago.NoAprobado
        assertEquals(SituacionPago.SinPago, escenario.conciliar.ejecutar(citaIdDePrueba))
        assertNull(escenario.pagos.buscar(citaIdDePrueba))
    }

    @Test
    fun `el pago tardio de un intento abandonado se registra aunque haya uno nuevo`() {
        val viejo = escenario.intento("100000000001", Duration.ofHours(2))
        escenario.intento("100000000002", Duration.ofMinutes(1))
        escenario.pasarela.estado = EstadoPago.SinIniciar
        escenario.pasarela.estadosPorFactura[viejo.factura] = EstadoPago.Aprobado("CUS-TARDE")
        val pago = PagoCopago("CUS-TARDE", Copago(5000), ahora)
        assertEquals(SituacionPago.Pagado(pago), escenario.conciliar.ejecutar(citaIdDePrueba))
    }
}

class ConciliarPagoCopagoBloqueoTest {
    private val escenario = EscenarioConciliacion()

    @Test
    fun `un intento en curso o sin respuesta bloquea un cobro nuevo`() {
        val viejo = escenario.intento("100000000001", Duration.ofHours(2))
        escenario.intento("100000000002", Duration.ofMinutes(1))
        escenario.pasarela.estado = EstadoPago.SinIniciar
        escenario.pasarela.estadosPorFactura[viejo.factura] = EstadoPago.EnCurso
        assertEquals(SituacionPago.EnCurso, escenario.conciliar.ejecutar(citaIdDePrueba))
        escenario.pasarela.estadosPorFactura[viejo.factura] = EstadoPago.NoDisponible
        assertEquals(SituacionPago.NoDisponible, escenario.conciliar.ejecutar(citaIdDePrueba))
    }
}
