package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.GeneradorFactura
import java.security.SecureRandom

/** 4758 son las teclas de HSLV en un teléfono. Empieza en 4, así que el código no pierde dígitos si 1cero1 lo trata como número. */
private const val PREFIJO = "4758"
private const val DIGITOS_ALEATORIOS = 14

/** Prefijo fijo y 14 dígitos aleatorios: 18 en total, el máximo de `Factura`. Quedan 10^14 combinaciones. */
class GeneradorFacturaAleatorio(private val aleatorio: SecureRandom) : GeneradorFactura {
    override fun nuevo(): CodigoFactura {
        val sufijo = String(CharArray(DIGITOS_ALEATORIOS) { '0' + aleatorio.nextInt(10) })
        return requireNotNull(CodigoFactura.de(PREFIJO + sufijo))
    }
}
