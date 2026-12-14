package com.hospital.facturacion.service.copago

import com.hospital.facturacion.PasarelaDePrueba
import com.hospital.facturacion.data.copago.IntentosPagoMemoria
import com.hospital.facturacion.data.copago.PagosCopagoMemoria
import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.copago.EstadoPago
import com.hospital.facturacion.intentoDePrueba
import com.hospital.facturacion.relojDePrueba
import java.time.Duration
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull

class ConciliarPagosPendientesTest {
    @Test
    fun `registra los pagos aprobados de los intentos recientes y deja los anteriores a la ventana`() {
        val pagos = PagosCopagoMemoria()
        val intentos = IntentosPagoMemoria()
        val pasarela = PasarelaDePrueba(EstadoPago.Aprobado("CUS-1"))
        val reciente = requireNotNull(CitaId.de("cita-reciente"))
        val antigua = requireNotNull(CitaId.de("cita-antigua"))
        intentos.guardar(intentoDePrueba("100000000003", reciente).copy(fecha = relojDePrueba.instant().minus(Duration.ofHours(1))))
        intentos.guardar(intentoDePrueba("100000000006", antigua).copy(fecha = relojDePrueba.instant().minus(Duration.ofDays(4))))
        val conciliar = ConciliarPagoCopago(pagos, intentos, pasarela, relojDePrueba, Duration.ofMinutes(30))
        ConciliarPagosPendientes(intentos, conciliar, relojDePrueba, Duration.ofHours(72)).ejecutar()
        assertNotNull(pagos.buscar(reciente))
        assertNull(pagos.buscar(antigua))
        assertEquals(1, pasarela.consultas.size)
    }
}
