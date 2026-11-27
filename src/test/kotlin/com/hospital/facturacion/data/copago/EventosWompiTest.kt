package com.hospital.facturacion.data.copago

import com.hospital.facturacion.citaIdDePrueba
import com.hospital.facturacion.domain.copago.LecturaNotificacion
import com.hospital.facturacion.domain.copago.NotificacionPago
import com.hospital.facturacion.domain.copago.TokenPago
import com.hospital.facturacion.eventoWompi
import kotlin.test.Test
import kotlin.test.assertEquals

class EventosWompiTest {
    private val secreto = "test_events_prueba"
    private val eventos = EventosWompi(secreto)

    @Test
    fun `lee el pago aprobado con la firma en mayusculas o minusculas`() {
        val pago = LecturaNotificacion.Pago(NotificacionPago(citaIdDePrueba, requireNotNull(TokenPago.de("tx-1"))))
        assertEquals(pago, eventos.leer(eventoWompi(secreto, "tx-1", "APPROVED", "cita-1_a1b2c3d4e5f6")))
        assertEquals(pago, eventos.leer(eventoWompi(secreto, "tx-1", "APPROVED", "cita-1_a1b2c3d4e5f6", mayusculas = true)))
    }

    @Test
    fun `rechaza la firma de otro secreto, alterada o ausente`() {
        assertEquals(LecturaNotificacion.FirmaInvalida, eventos.leer(eventoWompi("test_events_otro", "tx-1", "APPROVED", "cita-1_a1")))
        val alterado = eventoWompi(secreto, "tx-1", "DECLINED", "cita-1_a1").replace("DECLINED", "APPROVED")
        assertEquals(LecturaNotificacion.FirmaInvalida, eventos.leer(alterado))
        assertEquals(LecturaNotificacion.FirmaInvalida, eventos.leer("""{"event":"transaction.updated","data":{}}"""))
        assertEquals(LecturaNotificacion.FirmaInvalida, eventos.leer("no es json"))
    }

    @Test
    fun `un evento autentico sin pago aprobado de una cita no registra nada`() {
        assertEquals(LecturaNotificacion.SinPago, eventos.leer(eventoWompi(secreto, "tx-1", "DECLINED", "cita-1_a1")))
        assertEquals(LecturaNotificacion.SinPago, eventos.leer(eventoWompi(secreto, "tx-1", "APPROVED", "factura-externa")))
        assertEquals(LecturaNotificacion.SinPago, eventos.leer(eventoWompi(secreto, "tx-1", "APPROVED", "cita-1_a1", tipo = "nequi_token.updated")))
    }
}
