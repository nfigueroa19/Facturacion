package com.hospital.facturacion.service.paciente

import com.hospital.facturacion.domain.cita.Cita
import com.hospital.facturacion.domain.copago.Pagador
import com.hospital.facturacion.domain.prefactura.SolicitudPrefacturaRepositorio
import com.hospital.facturacion.domain.prefactura.admiteCambiosDelPaciente
import com.hospital.facturacion.service.copago.ConciliarPagoCopago
import com.hospital.facturacion.service.copago.CrearCobroCopago
import com.hospital.facturacion.service.copago.SituacionPago

/** Antes de crear un cobro revisa el anterior, como pide el flujo de 1cero1: así un reintento no cobra dos veces. */
class IniciarPagoCopago(
    private val solicitudes: SolicitudPrefacturaRepositorio,
    private val conciliar: ConciliarPagoCopago,
    private val cobro: CrearCobroCopago,
) {
    fun ejecutar(cita: Cita, pagador: Pagador): ResultadoInicioPago {
        val copago = cita.copago ?: return ImpedimentoPago.SinCopago
        if (!solicitudes.buscarPorCita(cita.id).admiteCambiosDelPaciente()) return ImpedimentoPago.NoEditable
        val errores = pagador.errores()
        if (errores.isNotEmpty()) return ResultadoInicioPago.DatosInvalidos(errores)
        return when (val situacion = conciliar.ejecutar(cita.id)) {
            is SituacionPago.Pagado -> ImpedimentoPago.YaPagado
            is SituacionPago.PorPagar -> ResultadoInicioPago.Lista(situacion.intento.url)
            SituacionPago.EnCurso -> ImpedimentoPago.EnCurso
            SituacionPago.NoDisponible -> ResultadoInicioPago.PasarelaNoDisponible
            SituacionPago.SinPago -> cobro.ejecutar(cita.id, copago, pagador)
                ?.let { ResultadoInicioPago.Lista(it.url) } ?: ResultadoInicioPago.PasarelaNoDisponible
        }
    }
}
