package com.hospital.facturacion.data.copago

import com.hospital.facturacion.citaConCopago
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.ResultadoPasarela
import com.hospital.facturacion.domain.copago.TokenPago
import kotlin.test.Test
import kotlin.test.assertEquals

class PasarelaWompiTest {
    private val copago = Copago(5000)
    private val medio = requireNotNull(TokenPago.de("15113-1729800000-12345"))

    private fun transaccion(estado: EstadoTransaccionWompi, referencia: String = "cita-1_0a0a0a0a0a0a", monto: Long = 500_000, moneda: String = "COP") =
        ConsultaTransaccion.Encontrada(TransaccionWompi(medio.valor, estado, referencia, monto, moneda))

    private fun verificar(consulta: ConsultaTransaccion) = PasarelaWompi { consulta }.verificar(citaConCopago, copago, medio)

    @Test
    fun `aprueba con el ID de la transaccion y clasifica el resto segun el estado de Wompi`() {
        assertEquals(ResultadoPasarela.Aprobado(medio.valor), verificar(transaccion(EstadoTransaccionWompi.APPROVED)))
        assertEquals(ResultadoPasarela.NoAprobado, verificar(transaccion(EstadoTransaccionWompi.DECLINED)))
        assertEquals(ResultadoPasarela.NoAprobado, verificar(transaccion(EstadoTransaccionWompi.VOIDED)))
        assertEquals(ResultadoPasarela.NoAprobado, verificar(transaccion(EstadoTransaccionWompi.ERROR)))
        assertEquals(ResultadoPasarela.NoAprobado, verificar(ConsultaTransaccion.NoExiste))
        assertEquals(ResultadoPasarela.NoDisponible, verificar(transaccion(EstadoTransaccionWompi.PENDING)))
        assertEquals(ResultadoPasarela.NoDisponible, verificar(ConsultaTransaccion.Falla))
    }

    @Test
    fun `una transaccion aprobada de otra cita, por otro valor o en otra moneda no cuenta como aprobada`() {
        assertEquals(ResultadoPasarela.NoAprobado, verificar(transaccion(EstadoTransaccionWompi.APPROVED, referencia = "cita-1-a_0a0a0a0a0a0a")))
        assertEquals(ResultadoPasarela.NoAprobado, verificar(transaccion(EstadoTransaccionWompi.APPROVED, monto = 100)))
        assertEquals(ResultadoPasarela.NoAprobado, verificar(transaccion(EstadoTransaccionWompi.APPROVED, moneda = "USD")))
    }
}
