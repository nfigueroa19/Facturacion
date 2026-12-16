import { Alert } from "@heroui/react";
import { useEffect, useReducer, useRef, useState } from "react";
import type { ClientePaciente } from "../../api/clientePaciente";
import type { Pago, PrefacturaPaciente } from "../../api/tipos";
import type { Texto } from "../../contenido/ContenidoContexto";
import { BotonesPaso } from "./BotonesPaso";
import { useEnvioSolicitud, vigilarSesion } from "./envioSolicitud";
import { esUltimoPaso, estadoInicial, pasoAnterior, reducirRadicacion, siguientePaso } from "./estadoRadicacion";
import { IndicadorPasos, type Paso } from "./IndicadorPasos";
import { PasoCopago } from "./PasoCopago";
import { PasoDatos } from "./PasoDatos";
import { PasoSoportes } from "./PasoSoportes";
import { ResumenCita } from "./ResumenCita";
import { ResumenSolicitud } from "./ResumenSolicitud";

interface Props {
  readonly cliente: ClientePaciente;
  readonly token: string;
  readonly prefactura: PrefacturaPaciente;
  readonly texto: Texto;
  /** Se llama tras radicar o si el servidor ya no admite cambios: en ambos casos se vuelve a leer la solicitud. */
  readonly onRadicada: () => void;
  readonly onSesionVencida: () => void;
}

/** Datos, soportes, revisión y copago (si la cita lo tiene). La solicitud se envía en el último paso, en una sola petición. */
export function FlujoRadicacion({ cliente, token, prefactura, texto, onRadicada, onSesionVencida }: Props) {
  const [estado, despachar] = useReducer(reducirRadicacion, prefactura, estadoInicial);
  const [pago, setPago] = useState<Pago | null>(prefactura.pago);
  const [verificandoPago, setVerificandoPago] = useState(false);
  const conSesion = vigilarSesion(onSesionVencida);
  const { enviando, enviar } = useEnvioSolicitud(
    () => conSesion(() => cliente.radicar(token, estado.valores)),
    (desenlace) => (desenlace.tipo === "terminada" ? onRadicada() : despachar(desenlace)),
  );
  const titulo = useTituloEnfocado(estado.paso);
  const { paso, pasos, aviso } = estado;
  const continuar = () => {
    const siguiente = siguientePaso(estado);
    if (siguiente.tipo !== "enviar") return despachar(siguiente);
    despachar({ tipo: "avisar", aviso: null });
    void enviar();
  };
  const sinPagar = paso === "copago" && pago === null;
  const copago = prefactura.cita.copagoPesos;
  return (
    <section aria-labelledby="titulo-paso" className="aparicion-estado flex flex-col gap-6">
      <IndicadorPasos pasos={[...pasos, "confirmacion"]} actual={pasos.indexOf(paso)} texto={texto} />
      <h1 id="titulo-paso" ref={titulo} tabIndex={-1} className="titulo-tramite outline-none">
        {texto(`${paso}.titulo`)}
      </h1>
      {aviso !== null && (
        <Alert status="danger" role="alert" className="aparicion-estado">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{texto(aviso)}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      {paso === "datos" && (
        <>
          <ResumenCita cita={prefactura.cita} pago={pago} texto={texto} />
          <PasoDatos
            campos={prefactura.formulario}
            valores={estado.valores}
            erroresServidor={estado.erroresServidor}
            texto={texto}
            onCambiar={(clave, valor) => despachar({ tipo: "cambiar-valor", clave, valor })}
            onContinuar={continuar}
          />
        </>
      )}
      {paso === "soportes" && (
        <PasoSoportes
          tamanoMaximo={prefactura.tamanoMaximoSoporteBytes}
          cargados={estado.cargados}
          texto={texto}
          subir={(tipo, archivo) => conSesion(() => cliente.subirSoporte(token, tipo, archivo))}
          onCargado={(soporte) => despachar({ tipo: "soporte-cargado", soporte })}
        />
      )}
      {paso === "copago" && copago !== null && (
        <PasoCopago
          valor={copago}
          pago={pago}
          texto={texto}
          consultar={(senal) => conSesion(() => cliente.estadoCopago(token, senal))}
          iniciar={(pagador) => conSesion(() => cliente.iniciarPagoCopago(token, pagador))}
          esperar={(senal) => conSesion(() => cliente.esperarPagoCopago(token, senal))}
          onPagado={setPago}
          onVerificando={setVerificandoPago}
        />
      )}
      {paso === "resumen" && (
        <ResumenSolicitud
          campos={prefactura.formulario}
          valores={estado.valores}
          cargados={estado.cargados}
          conCopago={copago !== null}
          texto={texto}
          onCambiar={(destino) => despachar({ tipo: "ir", paso: destino, aviso: null, corrigiendo: true })}
        />
      )}
      {paso !== "datos" && (
        <BotonesPaso
          texto={texto}
          claveContinuar={sinPagar ? "copago.sin-pagar" : esUltimoPaso(estado) ? "envio.boton" : "pasos.continuar"}
          destacarContinuar={!sinPagar}
          enviando={enviando}
          verificandoPago={verificandoPago}
          onVolver={() => despachar({ tipo: "ir", paso: pasoAnterior(estado), aviso: null, corrigiendo: false })}
          onContinuar={continuar}
        />
      )}
    </section>
  );
}

// Al cambiar de paso, el foco va al título para que el lector de pantalla anuncie dónde está el paciente.
function useTituloEnfocado(paso: Paso) {
  const titulo = useRef<HTMLHeadingElement>(null);
  const primerRender = useRef(true);
  useEffect(() => {
    if (primerRender.current) primerRender.current = false;
    else titulo.current?.focus();
  }, [paso]);
  return titulo;
}
