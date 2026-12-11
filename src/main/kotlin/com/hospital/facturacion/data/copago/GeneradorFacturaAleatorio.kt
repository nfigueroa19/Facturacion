package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.GeneradorFactura
import java.security.SecureRandom

private const val PREFIJO = "HSLV"
private const val ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"

/** `HSLV` y 14 caracteres aleatorios: 18 en total, el máximo de `Factura`. Sin 0, O, 1 ni I para leerlo por teléfono. */
class GeneradorFacturaAleatorio(private val aleatorio: SecureRandom) : GeneradorFactura {
    override fun nuevo(): CodigoFactura {
        val sufijo = String(CharArray(14) { ALFABETO[aleatorio.nextInt(ALFABETO.length)] })
        return requireNotNull(CodigoFactura.de(PREFIJO + sufijo))
    }
}
