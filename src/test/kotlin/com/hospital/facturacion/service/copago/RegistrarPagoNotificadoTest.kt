package com.hospital.facturacion.service.copago

import com.hospital.facturacion.citaConCopago
import com.hospital.facturacion.citaIdDePrueba
import com.hospital.facturacion.data.copago.PagosCopagoMemoria
import com.hospital.facturacion.domain.cita.AgendaCitas
import com.hospital.facturacion.domain.cita.Cita
import com.hospital.facturacion.domain.cita.CitaId
import com.hospital.facturacion.domain.copago.LecturaNotificacion
import com.hospital.facturacion.domain.copago.NotificacionPago
import com.hospital.facturacion.domain.copago.PagoCopago
import com.hospital.facturacion.domain.copago.PasarelaPagos
import com.hospital.facturacion.domain.copago.ResultadoPasarela
import com.hospital.facturacion.domain.copago.TokenPago
import com.hospital.facturacion.relojDePrueba
import kotlin.test.Test
import kotlin.test.assertEquals

class RegistrarPagoNotificadoTest {
    private val pagos = PagosCopagoMemoria()
    private val agenda = AgendaDeUnaCita(citaConCopago)
    private var verificaciones = 0
    private val aprueba = PasarelaPagos { _, _, transaccion ->
        verificaciones++
        ResultadoPasarela.Aprobado(transaccion.valor)
    }

    private fun aviso(transaccion: String, cita: CitaId = citaIdDePrueba) =
        LecturaNotificacion.Pago(NotificacionPago(cita, requireNotNull(TokenPago.de(transaccion))))

    private fun registrar(lectura: LecturaNotificacion, pasarela: PasarelaPagos = aprueba) =
        RegistrarPagoNotificado({ lectura }, agenda, pagos, pasarela, relojDePrueba).ejecutar("cuerpo")

    @Test
    fun `registra el pago verificado una sola vez aunque el aviso se repita`() {
        assertEquals(ResultadoNotificacion.Registrado, registrar(aviso("tx-1")))
        assertEquals(PagoCopago("tx-1", requireNotNull(citaConCopago.copago), relojDePrueba.instant()), pagos.buscar(citaIdDePrueba))
        assertEquals(ResultadoNotificacion.SinCambios, registrar(aviso("tx-1")))
        assertEquals(1, verificaciones)
    }

    @Test
    fun `un segundo pago aprobado de la misma cita queda como duplicado sin reemplazar el primero`() {
        registrar(aviso("tx-1"))
        assertEquals(ResultadoNotificacion.PagoDuplicado(aviso("tx-2").notificacion), registrar(aviso("tx-2")))
        assertEquals("tx-1", pagos.buscar(citaIdDePrueba)?.referencia)
    }

    @Test
    fun `pide reintento si la pasarela no responde y descarta lo que no verifica`() {
        assertEquals(ResultadoNotificacion.PasarelaNoDisponible, registrar(aviso("tx-1"), { _, _, _ -> ResultadoPasarela.NoDisponible }))
        assertEquals(ResultadoNotificacion.SinCambios, registrar(aviso("tx-1"), { _, _, _ -> ResultadoPasarela.NoAprobado }))
        assertEquals(ResultadoNotificacion.SinCambios, registrar(aviso("tx-1", requireNotNull(CitaId.de("cita-borrada")))))
        assertEquals(ResultadoNotificacion.FirmaInvalida, registrar(LecturaNotificacion.FirmaInvalida))
        assertEquals(ResultadoNotificacion.SinCambios, registrar(LecturaNotificacion.SinPago))
        assertEquals(null, pagos.buscar(citaIdDePrueba))
        assertEquals(0, verificaciones)
    }
}

private class AgendaDeUnaCita(private val cita: Cita) : AgendaCitas {
    override fun buscar(id: CitaId) = cita.takeIf { it.id == id }

    override fun buscarPorAcceso(identificacion: String, codigoAcceso: String) = null

    override fun buscarPorIdentificacion(identificacion: String) = emptyList<Cita>()
}
