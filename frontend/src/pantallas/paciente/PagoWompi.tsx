import { Alert, Button, Form, Label, Radio, RadioGroup } from "@heroui/react";
import { useState, type FormEvent } from "react";
import { ErrorWompi, type EstadoTransaccion, type MedioWompi, type PasarelaNavegador } from "../../api/pasarelaWompi";
import type { CheckoutPago } from "../../api/tipos";
import type { Texto } from "../../contenido/ContenidoContexto";
import { conValores, pesos } from "../../formato";
import { AceptacionWompi, type Aceptacion } from "./AceptacionWompi";
import { CampoWompi, CamposNequi, CamposPse, CamposTarjeta, sinEspacios } from "./CamposWompi";
import { DatosPruebaWompi } from "./DatosPruebaWompi";

interface Props {
  readonly valor: number;
  /** Primer checkout: llave pública y enlaces de los contratos. Cada intento pide uno nuevo, con tokens sin usar. */
  readonly checkout: CheckoutPago;
  readonly texto: Texto;
  readonly preparar: () => Promise<CheckoutPago>;
  /** true si el backend ya registró el pago; false si no apareció en el tiempo máximo o no se pudo consultar. */
  readonly confirmar: () => Promise<boolean>;
  readonly pasarela: PasarelaNavegador;
}

const MEDIOS = ["CARD", "NEQUI", "PSE"] as const;
type TipoMedio = (typeof MEDIOS)[number];
type Etapa = "inactivo" | "procesando" | "confirmando";
type Aviso = { readonly tono: "danger" | "warning"; readonly clave: string };

// APPROVED y PENDING no están aquí: en ambos casos el pago puede quedar registrado y el portal espera al backend.
const RECHAZOS: Partial<Record<EstadoTransaccion, string>> = {
  DECLINED: "copago.rechazo.RECHAZADA",
  VOIDED: "copago.rechazo.RECHAZADA",
  ERROR: "copago.rechazo.ERROR_PASARELA",
};

function leerMedio(tipo: TipoMedio, datos: FormData): MedioWompi {
  const campo = (nombre: string) => String(datos.get(nombre) ?? "").trim();
  switch (tipo) {
    case "CARD":
      return { tipo, numero: sinEspacios(campo("numero")), titular: campo("titular"), mes: campo("mes").padStart(2, "0"), anio: campo("anio"), cvc: campo("cvc") };
    case "NEQUI":
      return { tipo, celular: campo("celular") };
    case "PSE":
      return { tipo, banco: campo("banco"), tipoDocumento: campo("tipoDocumento"), documento: campo("documento") };
  }
}

/**
 * El copago queda pagado cuando el backend recibe el evento firmado de Wompi. Si no llega a tiempo, el aviso pide
 * revisar antes de pagar otra vez, porque Wompi puede aprobarlo después.
 */
export function PagoWompi({ valor, checkout, texto, preparar, confirmar, pasarela }: Props) {
  const [medio, setMedio] = useState<TipoMedio>("CARD");
  const [aceptacion, setAceptacion] = useState<Aceptacion>({ terminos: false, datos: false });
  const [faltaAceptar, setFaltaAceptar] = useState(false);
  const [etapa, setEtapa] = useState<Etapa>("inactivo");
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const esperarRegistro = async () => {
    setEtapa("confirmando");
    if (!(await confirmar())) setAviso({ tono: "warning", clave: "copago.wompi.sin-confirmar" });
  };

  const cobrar = async (datos: FormData) => {
    setEtapa("procesando");
    setAviso(null);
    try {
      const intento = await preparar();
      const estado = await pasarela.pagar(intento, leerMedio(medio, datos), String(datos.get("correo") ?? "").trim());
      const rechazo = RECHAZOS[estado];
      if (rechazo === undefined) await esperarRegistro();
      else setAviso({ tono: "danger", clave: rechazo });
    } catch (error) {
      setAviso({ tono: "danger", clave: error instanceof ErrorWompi ? "copago.wompi.datos-invalidos" : "copago.wompi.error" });
    }
    setEtapa("inactivo");
  };

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const aceptada = aceptacion.terminos && aceptacion.datos;
    setFaltaAceptar(!aceptada);
    if (aceptada) void cobrar(new FormData(evento.currentTarget));
  };

  return (
    <Form onSubmit={enviar} className="flex flex-col gap-6">
      <div className="flex flex-col items-start gap-2">
        <h2 className="text-lg font-bold text-ink">{texto("copago.wompi.titulo")}</h2>
        <p className="text-sm text-ink-subtle">{texto("copago.wompi.sandbox")}</p>
        <DatosPruebaWompi texto={texto} />
      </div>
      <RadioGroup value={medio} onChange={(valor) => setMedio(valor as TipoMedio)} orientation="horizontal" className="flex flex-col gap-2">
        <Label className="text-base font-medium text-ink">{texto("copago.wompi.medio")}</Label>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {MEDIOS.map((opcion) => (
            <Radio key={opcion} value={opcion} className="min-h-11">
              <Radio.Content className="min-h-11 items-center text-base text-ink">
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <Label>{texto(`copago.wompi.medio.${opcion}`)}</Label>
              </Radio.Content>
            </Radio>
          ))}
        </div>
      </RadioGroup>
      {medio === "CARD" && <CamposTarjeta texto={texto} />}
      {medio === "NEQUI" && <CamposNequi texto={texto} />}
      {medio === "PSE" && <CamposPse texto={texto} bancos={() => pasarela.bancosPse(checkout.llavePublica)} />}
      <CampoWompi nombre="correo" texto={texto} tipo="email" modo="email" autoComplete="email" largo={120} valido={(valor) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(valor)} />
      <AceptacionWompi contratos={checkout.aceptacion} aceptacion={aceptacion} faltaAceptar={faltaAceptar} texto={texto} onCambiar={setAceptacion} />
      {etapa !== "inactivo" && (
        <Alert status="accent" role="status" className="aparicion-estado">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{texto(`copago.wompi.${etapa}`)}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {aviso !== null && (
        <Alert status={aviso.tono} role="alert" className="aparicion-estado">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{texto(aviso.clave)}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      <Button type="submit" size="lg" isPending={etapa !== "inactivo"} className="w-full sm:w-auto sm:self-start">
        {conValores(texto("copago.wompi.pagar"), { valor: pesos(valor) })}
      </Button>
    </Form>
  );
}
