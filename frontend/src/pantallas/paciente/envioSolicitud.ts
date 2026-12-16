import { useState } from "react";
import type { ResultadoRadicacion } from "../../api/clientePaciente";
import { ErrorApi, esSesionVencida } from "../../api/http";

export type DesenlaceEnvio =
  | Extract<ResultadoRadicacion, { tipo: "invalida" }>
  | { readonly tipo: "terminada" }
  | { readonly tipo: "sin-conexion" };

/** Avisa si la sesión venció durante la llamada; el error sigue su curso para que quien llama lo maneje. */
export const vigilarSesion =
  (onSesionVencida: () => void) =>
  async <T,>(accion: () => Promise<T>): Promise<T> => {
    try {
      return await accion();
    } catch (error) {
      if (esSesionVencida(error)) onSesionVencida();
      throw error;
    }
  };

// Un 409 indica que el servidor ya no admite cambios: igual que al radicar, hay que volver a leer la solicitud.
async function desenlaceEnvio(radicar: () => Promise<ResultadoRadicacion>): Promise<DesenlaceEnvio> {
  try {
    const resultado = await radicar();
    return resultado.tipo === "radicada" ? { tipo: "terminada" } : resultado;
  } catch (error) {
    return error instanceof ErrorApi && error.estado === 409 ? { tipo: "terminada" } : { tipo: "sin-conexion" };
  }
}

export function useEnvioSolicitud(radicar: () => Promise<ResultadoRadicacion>, reaccionar: (desenlace: DesenlaceEnvio) => void) {
  const [enviando, setEnviando] = useState(false);
  const enviar = async () => {
    setEnviando(true);
    reaccionar(await desenlaceEnvio(radicar));
    setEnviando(false);
  };
  return { enviando, enviar };
}
