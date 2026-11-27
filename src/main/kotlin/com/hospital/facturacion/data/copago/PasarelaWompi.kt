package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.cita.Cita
import com.hospital.facturacion.domain.cita.Copago
import com.hospital.facturacion.domain.copago.PasarelaPagos
import com.hospital.facturacion.domain.copago.ResultadoPasarela
import com.hospital.facturacion.domain.copago.TokenPago

/**
 * Verifica en Wompi la transacción que el navegador creó. Solo la da por pagada si es de esta cita, por el valor del
 * copago y en pesos, aunque Wompi la haya aprobado.
 */
class PasarelaWompi(private val transacciones: TransaccionesWompi) : PasarelaPagos {
    override fun verificar(cita: Cita, copago: Copago, transaccion: TokenPago): ResultadoPasarela =
        when (val consulta = transacciones.consultar(transaccion.valor)) {
            ConsultaTransaccion.NoExiste -> ResultadoPasarela.NoAprobado
            ConsultaTransaccion.Falla -> ResultadoPasarela.NoDisponible
            is ConsultaTransaccion.Encontrada -> resultado(consulta.transaccion, cita, copago)
        }
}

// PENDING se puede volver a verificar: Wompi reintenta el aviso y para entonces la transacción ya terminó.
private fun resultado(transaccion: TransaccionWompi, cita: Cita, copago: Copago): ResultadoPasarela {
    val corresponde = transaccion.referencia.startsWith(prefijoReferencia(cita.id)) &&
        transaccion.montoCentavos == copago.centavos() &&
        transaccion.moneda == MONEDA_WOMPI
    if (!corresponde) return ResultadoPasarela.NoAprobado
    return when (transaccion.estado) {
        EstadoTransaccionWompi.APPROVED -> ResultadoPasarela.Aprobado(transaccion.id)
        EstadoTransaccionWompi.DECLINED, EstadoTransaccionWompi.VOIDED, EstadoTransaccionWompi.ERROR -> ResultadoPasarela.NoAprobado
        EstadoTransaccionWompi.PENDING -> ResultadoPasarela.NoDisponible
    }
}
