import { Alert, Button } from "@heroui/react";
import { useEffect, useState } from "react";
import type { ResultadoInicioPago } from "../../api/clientePaciente";
import type { CampoPagador, EstadoCopago, Pagador, Pago } from "../../api/tipos";
import type { Texto } from "../../contenido/ContenidoContexto";
import { EsperaPago } from "./EsperaPago";
import { FormularioPagador } from "./FormularioPagador";

interface Props {
  readonly valor: number;
  readonly texto: Texto;
  /** Estado que el backend dio al abrir el paso; un intento anterior puede seguir en curso. */
  readonly inicial: EstadoCopago;
  readonly iniciar: (pagador: Pagador) => Promise<ResultadoInicioPago>;
  readonly esperar: (senal: AbortSignal) => Promise<EstadoCopago>;
  readonly onPagado: (pago: Pago) => void;
}

type Etapa =
  | { readonly tipo: "formulario"; readonly aviso: string | null; readonly rechazados: readonly CampoPagador[] }
  | { readonly tipo: "esperando" | "sin-confirmar"; readonly url: string | null }
  | { readonly tipo: "no-disponible" };

const FORMULARIO: Extract<Etapa, { tipo: "formulario" }> = { tipo: "formulario", aviso: null, rechazados: [] };

function etapaDe(estado: EstadoCopago): Etapa {
  switch (estado.estado) {
    case "POR_PAGAR":
      return { tipo: "esperando", url: estado.url };
    case "EN_CURSO":
    case "PAGADO":
      return { tipo: "esperando", url: null };
    case "SIN_PAGO":
      return FORMULARIO;
    case "NO_DISPONIBLE":
      return { tipo: "no-disponible" };
  }
}

/**
 * Nunca crea un segundo cobro mientras el anterior siga en curso: el backend lo impide y aquí solo se ofrece volver a
 * verificar. Un pago no aprobado devuelve al formulario para intentar de nuevo.
 */
export function CobroEnLinea({ valor, texto, inicial, iniciar, esperar, onPagado }: Props) {
  const [etapa, setEtapa] = useState<Etapa>(() => etapaDe(inicial));
  const [enviando, setEnviando] = useState(false);
  const esperando = etapa.tipo === "esperando";
  const url = etapa.tipo === "esperando" || etapa.tipo === "sin-confirmar" ? etapa.url : null;

  useEffect(() => {
    if (!esperando) return;
    const control = new AbortController();
    esperar(control.signal)
      .then((estado) => {
        if (estado.estado === "PAGADO") onPagado(estado.pago);
        else if (estado.estado === "SIN_PAGO") setEtapa({ ...FORMULARIO, aviso: "copago.no-aprobado" });
        else setEtapa({ tipo: "sin-confirmar", url: estado.url ?? url });
      })
      .catch(() => {
        if (!control.signal.aborted) setEtapa({ tipo: "sin-confirmar", url });
      });
    return () => control.abort();
    // La espera empieza al entrar a "esperando"; `url` y las funciones no la reinician.
  }, [esperando]);

  const enviar = async (pagador: Pagador) => {
    setEnviando(true);
    try {
      const resultado = await iniciar(pagador);
      if (resultado.tipo === "abierto") setEtapa({ tipo: "esperando", url: resultado.url });
      else if (resultado.tipo === "invalido") setEtapa({ tipo: "formulario", aviso: "copago.pagador.rechazado", rechazados: resultado.errores });
      else if (resultado.motivo === "pasarela-no-disponible") setEtapa({ tipo: "no-disponible" });
      else setEtapa({ tipo: "esperando", url: null });
    } catch {
      setEtapa({ ...FORMULARIO, aviso: "copago.error-conexion" });
    } finally {
      setEnviando(false);
    }
  };

  if (etapa.tipo === "no-disponible") {
    return (
      <div className="flex flex-col items-start gap-4">
        <Alert status="warning" role="status" className="aparicion-estado">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{texto("copago.no-disponible")}</Alert.Description>
          </Alert.Content>
        </Alert>
        <Button variant="outline" size="lg" onPress={() => setEtapa(FORMULARIO)} className="w-full sm:w-auto">
          {texto("general.reintentar")}
        </Button>
      </div>
    );
  }
  if (etapa.tipo !== "formulario") {
    return <EsperaPago valor={valor} url={url} texto={texto} consultando={esperando} onVerificar={() => setEtapa({ tipo: "esperando", url })} />;
  }
  return (
    <div className="flex flex-col gap-4">
      {etapa.aviso !== null && (
        <Alert status="danger" role="alert" className="aparicion-estado">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{texto(etapa.aviso)}</Alert.Description>
          </Alert.Content>
        </Alert>
      )}
      <FormularioPagador valor={valor} texto={texto} enviando={enviando} rechazados={etapa.rechazados} onEnviar={(p) => void enviar(p)} />
    </div>
  );
}
