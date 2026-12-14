package com.hospital.facturacion.data.copago

import com.hospital.facturacion.domain.copago.CodigoFactura
import com.hospital.facturacion.domain.copago.GeneradorFactura
import java.security.SecureRandom

private const val LONGITUD = 18

/** 18 dígitos, el máximo de `Factura`. El primero nunca es 0 para que no se pierda si 1cero1 lo trata como número. */
class GeneradorFacturaAleatorio(private val aleatorio: SecureRandom) : GeneradorFactura {
    override fun nuevo(): CodigoFactura {
        val digitos = CharArray(LONGITUD) { '0' + aleatorio.nextInt(10) }
        digitos[0] = '1' + aleatorio.nextInt(9)
        return requireNotNull(CodigoFactura.de(String(digitos)))
    }
}
