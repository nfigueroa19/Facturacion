import { Alert, Button } from "@heroui/react";
import { useState } from "react";
import type { Texto } from "../../contenido/ContenidoContexto";
import { conValores, pesos } from "../../formato";
import { AvisoSalidaPago } from "./AvisoSalidaPago";

interface Props {
  readonly valor: number;
  /** Página de 1cero1 del intento; null si el banco ya tiene el pago y solo falta su respuesta. */
  readonly url: string | null;
  readonly texto: Texto;
  /** true mientras el portal consulta el estado; false cuando dejó de consultar sin una respuesta final. */
  readonly consultando: boolean;
  readonly onVerificar: () => void;
}

/**
 * El pago ocurre en la página de 1cero1, en otra pestaña: los bancos de PSE no se dejan mostrar dentro de otra página.
 * Un enlace real evita que el navegador lo bloquee como ventana emergente.
 */
export function EsperaPago({ valor, url, texto, consultando, onVerificar }: Props) {
  const [avisoAbierto, setAvisoAbierto] = useState(url !== null);
  return (
    <div className="flex flex-col items-start gap-4">
      {url !== null && <AvisoSalidaPago valor={valor} url={url} texto={texto} abierto={avisoAbierto} onCerrar={() => setAvisoAbierto(false)} />}
      {url !== null && (
        <>
          <p className="text-base text-ink">{texto("copago.abierto.instrucciones")}</p>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-[6px] bg-action px-5 text-base font-semibold text-white outline-offset-2 hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-focus-ring sm:w-auto"
          >
            {conValores(texto("copago.abierto.ir"), { valor: pesos(valor) })}
          </a>
        </>
      )}
      <Alert status={consultando ? "accent" : "warning"} role="status" className="aparicion-estado">
        <Alert.Indicator />
        <Alert.Content>
          <Alert.Description>{texto(consultando ? (url === null ? "copago.en-curso" : "copago.esperando") : "copago.sin-confirmar")}</Alert.Description>
        </Alert.Content>
      </Alert>
      {!consultando && (
        <Button variant="outline" size="lg" onPress={onVerificar} className="w-full sm:w-auto">
          {texto("copago.verificar")}
        </Button>
      )}
    </div>
  );
}
