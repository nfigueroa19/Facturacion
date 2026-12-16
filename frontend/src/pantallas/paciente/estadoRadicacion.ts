import type { ResultadoRadicacion } from "../../api/clientePaciente";
import { TIPOS_SOPORTE, type ErrorCampo, type PrefacturaPaciente, type TipoSoporte } from "../../api/tipos";
import type { Paso } from "./IndicadorPasos";

export interface EstadoRadicacion {
  readonly pasos: readonly Paso[];
  readonly paso: Paso;
  readonly valores: Readonly<Record<string, string>>;
  readonly erroresServidor: Readonly<Record<string, ErrorCampo>>;
  readonly cargados: ReadonlySet<TipoSoporte>;
  readonly aviso: string | null;
  /** Al corregir desde la revisión, "Continuar" regresa a ella en vez de recorrer otra vez los pasos que ya estaban bien. */
  readonly corrigiendo: boolean;
}

type Ir = { readonly tipo: "ir"; readonly paso: Paso; readonly aviso: string | null; readonly corrigiendo: boolean };
type Avisar = { readonly tipo: "avisar"; readonly aviso: string | null };

export type AccionRadicacion =
  | Ir
  | Avisar
  | { readonly tipo: "cambiar-valor"; readonly clave: string; readonly valor: string }
  | { readonly tipo: "soporte-cargado"; readonly soporte: TipoSoporte }
  | Extract<ResultadoRadicacion, { tipo: "invalida" }>
  | { readonly tipo: "sin-conexion" };

export type Siguiente = Ir | Avisar | { readonly tipo: "enviar" };

export function estadoInicial(prefactura: PrefacturaPaciente): EstadoRadicacion {
  const conCopago = prefactura.cita.copagoPesos !== null;
  return {
    pasos: ["datos", "soportes", "resumen", ...(conCopago ? ["copago" as const] : [])],
    paso: "datos",
    valores: prefactura.solicitud?.datos ?? {},
    erroresServidor: {},
    cargados: new Set(prefactura.soportes),
    aviso: null,
    corrigiendo: false,
  };
}

export function reducirRadicacion(estado: EstadoRadicacion, accion: AccionRadicacion): EstadoRadicacion {
  switch (accion.tipo) {
    case "ir":
      return { ...estado, paso: estado.pasos.includes(accion.paso) ? accion.paso : "datos", aviso: accion.aviso, corrigiendo: accion.corrigiendo };
    case "avisar":
      return { ...estado, aviso: accion.aviso };
    case "cambiar-valor": {
      const { [accion.clave]: _, ...erroresServidor } = estado.erroresServidor;
      return { ...estado, valores: { ...estado.valores, [accion.clave]: accion.valor }, erroresServidor };
    }
    case "soporte-cargado":
      return { ...estado, cargados: new Set([...estado.cargados, accion.soporte]), aviso: null };
    case "invalida":
      return conRechazo({ ...estado, erroresServidor: accion.errores }, accion.soportesFaltantes);
    case "sin-conexion":
      return { ...estado, aviso: "envio.error-conexion" };
  }
}

// El servidor rechazó el envío: primero se corrigen los datos; si están bien, faltaban soportes.
function conRechazo(estado: EstadoRadicacion, soportesFaltantes: readonly TipoSoporte[]): EstadoRadicacion {
  if (Object.keys(estado.erroresServidor).length > 0) return { ...estado, paso: "datos", aviso: "envio.datos-invalidos", corrigiendo: true };
  const cargados = new Set(TIPOS_SOPORTE.filter((tipo) => !soportesFaltantes.includes(tipo)));
  return { ...estado, cargados, paso: "soportes", aviso: "soportes.faltan", corrigiendo: true };
}

export const esUltimoPaso = ({ pasos, paso }: EstadoRadicacion): boolean => paso === pasos[pasos.length - 1];

export function siguientePaso(estado: EstadoRadicacion): Siguiente {
  const { pasos, paso, cargados, corrigiendo } = estado;
  if (paso === "soportes" && TIPOS_SOPORTE.some((tipo) => !cargados.has(tipo))) return { tipo: "avisar", aviso: "soportes.faltan" };
  if (esUltimoPaso(estado)) return { tipo: "enviar" };
  const destino = corrigiendo ? "resumen" : (pasos[pasos.indexOf(paso) + 1] ?? paso);
  return { tipo: "ir", paso: destino, aviso: null, corrigiendo: false };
}

export function pasoAnterior({ pasos, paso, corrigiendo }: EstadoRadicacion): Paso {
  return corrigiendo ? "resumen" : (pasos[pasos.indexOf(paso) - 1] ?? "datos");
}
