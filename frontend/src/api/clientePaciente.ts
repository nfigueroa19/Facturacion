import { ErrorApi, pedirJson, pedirSinRespuesta } from "./http";
import { pausaReal, type Pausa } from "./pausa";
import type { CampoPagador, ErrorCampo, EstadoCopago, EstadoPrefactura, MotivoRechazoPdf, Pagador, PrefacturaPaciente, TipoSoporte } from "./tipos";

export type ResultadoCarga = { readonly tipo: "cargado" } | { readonly tipo: "rechazado"; readonly motivo: MotivoRechazoPdf };

export type ResultadoRadicacion =
  | { readonly tipo: "radicada"; readonly consecutivo: string; readonly estado: EstadoPrefactura }
  | {
      readonly tipo: "invalida";
      readonly errores: Readonly<Record<string, ErrorCampo>>;
      readonly soportesFaltantes: readonly TipoSoporte[];
    };

type ErroresRadicacion = Omit<Extract<ResultadoRadicacion, { tipo: "invalida" }>, "tipo">;

/** Por qué no se abrió un cobro nuevo; cada motivo es un código de error del backend. */
export type ImpedimentoPago = "pago-en-curso" | "ya-pagado" | "pasarela-no-disponible";

export type ResultadoInicioPago =
  | { readonly tipo: "abierto"; readonly url: string }
  | { readonly tipo: "invalido"; readonly errores: readonly CampoPagador[] }
  | { readonly tipo: "impedido"; readonly motivo: ImpedimentoPago };

const IMPEDIMENTOS: readonly ImpedimentoPago[] = ["pago-en-curso", "ya-pagado", "pasarela-no-disponible"];
const esImpedimento = (codigo: string | null): codigo is ImpedimentoPago => IMPEDIMENTOS.some((impedimento) => impedimento === codigo);

export interface ClientePaciente {
  /** Devuelve el token, o null si la identificación y el ID de acceso no corresponden a una cita. */
  iniciarSesion(identificacion: string, codigoAcceso: string): Promise<string | null>;
  prefactura(token: string, senal: AbortSignal): Promise<PrefacturaPaciente>;
  subirSoporte(token: string, tipo: TipoSoporte, archivo: Blob): Promise<ResultadoCarga>;
  /** El backend pregunta a 1cero1 por el último intento y registra el pago si quedó aprobado. */
  estadoCopago(token: string, senal?: AbortSignal): Promise<EstadoCopago>;
  /** Crea el cobro en 1cero1 o devuelve la página del intento que aún no empezó. */
  iniciarPagoCopago(token: string, pagador: Pagador): Promise<ResultadoInicioPago>;
  /**
   * Consulta el estado hasta que quede pagado o no aprobado. Pasado el tiempo máximo devuelve el último estado; el
   * backend sigue conciliando el pago por su cuenta.
   */
  esperarPagoCopago(token: string, senal: AbortSignal): Promise<EstadoCopago>;
  radicar(token: string, datos: Readonly<Record<string, string>>): Promise<ResultadoRadicacion>;
}

// Un PSE puede tardar varios minutos en el banco. Pasados 10 minutos el portal deja de consultar, pero el backend sigue
// conciliando los intentos recientes y registra el pago cuando 1cero1 lo apruebe.
const CONSULTAS_PAGO = 120;
const ESPERA_PAGO_MS = 5000;
const ESTADOS_FINALES: readonly EstadoCopago["estado"][] = ["PAGADO", "SIN_PAGO"];

export function clientePacienteHttp(urlApi: string, pausa: Pausa = pausaReal): ClientePaciente {
  const url = (ruta: string) => `${urlApi}/api/paciente${ruta}`;
  const estadoCopago = (token: string, senal?: AbortSignal) => pedirJson<EstadoCopago>(url("/copago"), { token, senal });
  return {
    async iniciarSesion(identificacion, codigoAcceso) {
      try {
        const { token } = await pedirJson<{ token: string }>(url("/sesion"), { metodo: "POST", json: { identificacion, codigoAcceso } });
        return token;
      } catch (error) {
        if (error instanceof ErrorApi && error.codigo === "credenciales") return null;
        throw error;
      }
    },
    prefactura: (token, senal) => pedirJson(url("/prefactura"), { token, senal }),
    async subirSoporte(token, tipo, archivo) {
      try {
        await pedirSinRespuesta(url(`/soportes/${tipo}`), { metodo: "PUT", token, pdf: archivo });
        return { tipo: "cargado" };
      } catch (error) {
        if (error instanceof ErrorApi && error.estado === 422) return { tipo: "rechazado", motivo: error.codigo as MotivoRechazoPdf };
        throw error;
      }
    },
    estadoCopago,
    async iniciarPagoCopago(token, pagador) {
      try {
        const { url: pagina } = await pedirJson<{ url: string }>(url("/copago/pago"), { metodo: "POST", token, json: pagador });
        return { tipo: "abierto", url: pagina };
      } catch (error) {
        if (error instanceof ErrorApi && error.estado === 422) return { tipo: "invalido", errores: (error.cuerpo as { errores: CampoPagador[] }).errores };
        if (error instanceof ErrorApi && esImpedimento(error.codigo)) return { tipo: "impedido", motivo: error.codigo };
        throw error;
      }
    },
    async esperarPagoCopago(token, senal) {
      let estado = await estadoCopago(token, senal);
      for (let consulta = 1; consulta < CONSULTAS_PAGO && !ESTADOS_FINALES.includes(estado.estado); consulta++) {
        await pausa(ESPERA_PAGO_MS);
        senal.throwIfAborted();
        estado = await estadoCopago(token, senal);
      }
      return estado;
    },
    async radicar(token, datos) {
      try {
        const radicada = await pedirJson<{ consecutivo: string; estado: EstadoPrefactura }>(url("/solicitud"), { metodo: "POST", token, json: { datos } });
        return { tipo: "radicada", ...radicada };
      } catch (error) {
        if (error instanceof ErrorApi && error.estado === 422) return { tipo: "invalida", ...(error.cuerpo as ErroresRadicacion) };
        throw error;
      }
    },
  };
}

