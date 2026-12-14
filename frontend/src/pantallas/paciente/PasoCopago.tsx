import { Alert, Skeleton } from "@heroui/react";
import { useEffect } from "react";
import type { ResultadoInicioPago } from "../../api/clientePaciente";
import type { EstadoCopago, Pagador, Pago } from "../../api/tipos";
import { ErrorCarga } from "../../componentes/ErrorCarga";
import type { Texto } from "../../contenido/ContenidoContexto";
import { conValores, pesos } from "../../formato";
import { useCarga } from "../../useCarga";
import { CobroEnLinea } from "./CobroEnLinea";

interface Props {
  readonly valor: number;
  readonly pago: Pago | null;
  readonly texto: Texto;
  readonly consultar: (senal: AbortSignal) => Promise<EstadoCopago>;
  readonly iniciar: (pagador: Pagador) => Promise<ResultadoInicioPago>;
  readonly esperar: (senal: AbortSignal) => Promise<EstadoCopago>;
  readonly onPagado: (pago: Pago) => void;
  /** true mientras se consulta si ya hay un pago; el flujo bloquea sus botones para que no se salte el paso a medias. */
  readonly onVerificando: (verificando: boolean) => void;
}

/** El pago en la web es opcional (RN-10): si la pasarela lo rechaza, el paciente reintenta o paga en ventanilla. */
export function PasoCopago({ valor, pago, texto, consultar, iniciar, esperar, onPagado, onVerificando }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-[6px] border border-border p-4">
        <p className="text-sm font-medium text-ink-muted">{texto("copago.valor")}</p>
        <p className="text-2xl font-bold tabular-nums text-ink">{pesos(valor)}</p>
      </div>
      {pago !== null ? (
        <Alert status="success" role="status" className="aparicion-estado">
          <Alert.Indicator />
          <Alert.Content>
            <Alert.Description>{conValores(texto("copago.pagado"), { referencia: pago.referencia })}</Alert.Description>
          </Alert.Content>
        </Alert>
      ) : (
        <>
          <p className="text-base text-ink-muted">{texto("copago.ventanilla")}</p>
          <h2 className="text-lg font-bold text-ink">{texto("copago.linea.titulo")}</h2>
          <EstadoInicial valor={valor} texto={texto} consultar={consultar} iniciar={iniciar} esperar={esperar} onPagado={onPagado} onVerificando={onVerificando} />
        </>
      )}
    </div>
  );
}

/** Al abrir el paso se pregunta por un intento anterior: el paciente pudo pagar en otra pestaña o en otra sesión. */
function EstadoInicial({ valor, texto, consultar, iniciar, esperar, onPagado, onVerificando }: Omit<Props, "pago">) {
  const { carga, recargar } = useCarga((senal) => consultar(senal), []);
  useEffect(() => {
    onVerificando(carga.tipo === "cargando");
    return () => onVerificando(false);
    // `onVerificando` es un `setState`: no cambia entre renders.
  }, [carga.tipo]);
  const pagado = carga.tipo === "lista" && carga.valor.estado === "PAGADO" ? carga.valor.pago : null;
  useEffect(() => {
    if (pagado !== null) onPagado(pagado);
    // Solo importa el pago que llegó; `onPagado` cambia en cada render del flujo.
  }, [pagado]);
  if (pagado !== null) return null;
  switch (carga.tipo) {
    case "cargando":
      return (
        <div aria-busy="true" aria-label={texto("copago.estado.cargando")} className="flex flex-col gap-3">
          <Skeleton className="h-5 w-48 rounded-[6px]" />
          <Skeleton className="h-11 w-full rounded-[6px] sm:w-56" />
        </div>
      );
    case "error":
      return <ErrorCarga texto={texto} titulo="copago.estado.error" onReintentar={recargar} />;
    case "lista":
      return <CobroEnLinea valor={valor} texto={texto} inicial={carga.valor} iniciar={iniciar} esperar={esperar} onPagado={onPagado} />;
  }
}
