package com.hospital.facturacion.service.copago

import com.hospital.facturacion.domain.cita.AgendaCitas
import com.hospital.facturacion.domain.copago.LecturaNotificacion
import com.hospital.facturacion.domain.copago.NotificacionPago
import com.hospital.facturacion.domain.copago.NotificacionesPasarela
import com.hospital.facturacion.domain.copago.PagoCopago
import com.hospital.facturacion.domain.copago.PagosCopago
import com.hospital.facturacion.domain.copago.PasarelaPagos
import com.hospital.facturacion.domain.copago.ResultadoPasarela
import java.time.Clock

/**
 * Registra el pago que la pasarela confirma por su cuenta, por ejemplo un PSE que quedó pendiente en el navegador. No
 * exige que la solicitud admita cambios del paciente: el dinero ya se cobró y el pago debe quedar.
 */
class RegistrarPagoNotificado(
    private val notificaciones: NotificacionesPasarela,
    private val agenda: AgendaCitas,
    private val pagos: PagosCopago,
    private val pasarela: PasarelaPagos,
    private val reloj: Clock,
) {
    fun ejecutar(cuerpo: String): ResultadoNotificacion = when (val lectura = notificaciones.leer(cuerpo)) {
        LecturaNotificacion.FirmaInvalida -> ResultadoNotificacion.FirmaInvalida
        LecturaNotificacion.SinPago -> ResultadoNotificacion.SinCambios
        is LecturaNotificacion.Pago -> registrar(lectura.notificacion)
    }

    private fun registrar(notificacion: NotificacionPago): ResultadoNotificacion {
        val cita = agenda.buscar(notificacion.cita) ?: return ResultadoNotificacion.SinCambios
        val copago = cita.copago ?: return ResultadoNotificacion.SinCambios
        pagos.buscar(cita.id)?.let { return previo(it, notificacion) }
        return when (val verificacion = pasarela.verificar(cita, copago, notificacion.transaccion)) {
            is ResultadoPasarela.Aprobado -> {
                pagos.guardar(cita.id, PagoCopago(verificacion.referencia, copago, reloj.instant()))
                ResultadoNotificacion.Registrado
            }
            ResultadoPasarela.NoAprobado -> ResultadoNotificacion.SinCambios
            ResultadoPasarela.NoDisponible -> ResultadoNotificacion.PasarelaNoDisponible
        }
    }
}

// Wompi reintenta el mismo aviso: la misma transacción no cambia nada. Otra transacción aprobada es un segundo cobro.
private fun previo(pago: PagoCopago, notificacion: NotificacionPago) =
    if (pago.referencia == notificacion.transaccion.valor) ResultadoNotificacion.SinCambios else ResultadoNotificacion.PagoDuplicado(notificacion)
