-- Fase 15: cada transacción creada en la pasarela de 1cero1. La pasarela no avisa los pagos: el backend consulta el
-- último intento de cada cita y los recientes que siguen sin pago.
CREATE TABLE intento_pago (
    factura     TEXT PRIMARY KEY,
    cita        TEXT        NOT NULL,
    valor_pesos BIGINT      NOT NULL CHECK (valor_pesos > 0),
    url         TEXT        NOT NULL,
    fecha       TIMESTAMPTZ NOT NULL
);

CREATE INDEX intento_pago_cita_fecha ON intento_pago (cita, fecha DESC);
CREATE INDEX intento_pago_fecha ON intento_pago (fecha);
