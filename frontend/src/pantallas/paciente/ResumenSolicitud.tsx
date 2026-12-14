import { Button } from "@heroui/react";
import { CircleCheck } from "lucide-react";
import type { ReactNode } from "react";
import { TIPOS_SOPORTE, type Campo, type Cita, type Pago, type TipoSoporte } from "../../api/tipos";
import { textoCopago } from "../../componentes/textoCopago";
import type { Texto } from "../../contenido/ContenidoContexto";
import type { Paso } from "./IndicadorPasos";

interface Props {
  readonly campos: readonly Campo[];
  readonly valores: Readonly<Record<string, string>>;
  readonly cargados: ReadonlySet<TipoSoporte>;
  readonly cita: Cita;
  readonly pago: Pago | null;
  readonly texto: Texto;
  readonly onCambiar: (paso: Paso) => void;
}

/** Última revisión antes de enviar. Cada bloque vuelve al paso donde se diligenció. */
export function ResumenSolicitud({ campos, valores, cargados, cita, pago, texto, onCambiar }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-ink-muted">{texto("resumen.instruccion")}</p>
      <Bloque titulo={texto("datos.titulo")} paso="datos" texto={texto} onCambiar={onCambiar}>
        {campos.map((campo) => (
          <Fila key={campo.clave} etiqueta={campo.etiqueta} valor={valores[campo.clave]?.trim() || texto("resumen.sin-dato")} />
        ))}
      </Bloque>
      <Bloque titulo={texto("soportes.titulo")} paso="soportes" texto={texto} onCambiar={onCambiar}>
        {TIPOS_SOPORTE.map((tipo) => (
          <Fila key={tipo} etiqueta={texto(`soportes.${tipo}`)} valor={cargados.has(tipo) ? texto("resumen.cargado") : texto("soportes.estado.pendiente")} icono={cargados.has(tipo)} />
        ))}
      </Bloque>
      {cita.copagoPesos !== null && (
        <Bloque titulo={texto("copago.titulo")} paso="copago" texto={texto} onCambiar={onCambiar}>
          <Fila etiqueta={texto("cita.copago")} valor={textoCopago(cita, pago, texto)} />
        </Bloque>
      )}
    </div>
  );
}

interface PropsBloque {
  readonly titulo: string;
  readonly paso: Paso;
  readonly texto: Texto;
  readonly onCambiar: (paso: Paso) => void;
  readonly children: ReactNode;
}

function Bloque({ titulo, paso, texto, onCambiar, children }: PropsBloque) {
  return (
    <section className="flex flex-col gap-3 rounded-[6px] border border-border p-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-ink">{titulo}</h2>
        <Button variant="outline" aria-label={`${texto("resumen.cambiar")} ${titulo}`} onPress={() => onCambiar(paso)} className="min-h-11">
          {texto("resumen.cambiar")}
        </Button>
      </div>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 sm:grid-cols-[max-content_1fr]">{children}</dl>
    </section>
  );
}

function Fila({ etiqueta, valor, icono = false }: { etiqueta: string; valor: string; icono?: boolean }) {
  return (
    <div className="contents">
      <dt className="text-sm font-medium text-ink-muted sm:text-base">{etiqueta}</dt>
      <dd className="inline-flex items-center gap-1.5 text-base text-ink">
        {icono && <CircleCheck aria-hidden="true" className="size-5 text-action" />}
        {valor}
      </dd>
    </div>
  );
}
