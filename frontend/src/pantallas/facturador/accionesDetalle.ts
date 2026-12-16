import { useState } from "react";
import type { ClienteFacturador } from "../../api/clienteFacturador";
import { ErrorApi, esSesionVencida } from "../../api/http";
import type { DetalleSolicitud, ItemRevision } from "../../api/tipos";
import type { AccionesDeAtencion } from "./AccionesAtencion";

export type Aviso = { readonly exito: boolean; readonly clave: string };

export interface AccionesDetalle {
  readonly aprobar: (revisados: readonly ItemRevision[]) => Promise<void>;
  readonly registrarNovedad: (descripcion: string) => Promise<void>;
  readonly confirmarLlegada: () => Promise<void>;
  readonly atencion: AccionesDeAtencion;
}

type Ejecutar = (accion: () => Promise<void>, exito: string) => Promise<void>;

interface Opciones {
  readonly cliente: ClienteFacturador;
  readonly token: string;
  readonly consecutivo: string;
  /** Corre después de cada acción, haya funcionado o no: el estado cambió o puede haber cambiado. */
  readonly alTerminar: () => void;
  readonly onSesionVencida: () => void;
}

export function useAccionesDetalle({ cliente, token, consecutivo, alTerminar, onSesionVencida }: Opciones) {
  const [aviso, setAviso] = useState<Aviso | null>(null);

  const ejecutar: Ejecutar = async (accion, exito) => {
    setAviso(null);
    try {
      await accion();
      setAviso({ exito: true, clave: exito });
    } catch (error) {
      if (esSesionVencida(error)) return onSesionVencida();
      setAviso({ exito: false, clave: claveDeError(error) });
    }
    alTerminar();
  };

  return { aviso, acciones: accionesDelCliente(cliente, token, consecutivo, ejecutar) };
}

function accionesDelCliente(cliente: ClienteFacturador, token: string, consecutivo: string, ejecutar: Ejecutar): AccionesDetalle {
  return {
    aprobar: (revisados) => ejecutar(() => cliente.aprobar(token, consecutivo, revisados), "acciones.hecho.aprobar"),
    registrarNovedad: (descripcion) => ejecutar(() => cliente.registrarNovedad(token, consecutivo, descripcion), "acciones.hecho.novedad"),
    confirmarLlegada: () => ejecutar(() => cliente.confirmarLlegada(token, consecutivo), "acciones.hecho.llegada"),
    atencion: {
      registrarIngreso: (numero) => ejecutar(() => cliente.registrarIngreso(token, consecutivo, numero), "acciones.hecho.ingreso"),
      anularIngreso: (motivo) => ejecutar(() => cliente.anularIngreso(token, consecutivo, motivo), "acciones.hecho.anulacion"),
      registrarIntentoFallido: (error) => ejecutar(() => cliente.registrarIntentoFallido(token, consecutivo, error), "acciones.hecho.intento"),
      registrarFactura: (numero) => ejecutar(() => cliente.registrarFactura(token, consecutivo, numero), "acciones.hecho.factura"),
    },
  };
}

/** El backend explica el rechazo con un código estable; cada uno tiene su texto en contenido.json. */
export function claveDeError(error: unknown): string {
  if (!(error instanceof ErrorApi)) return "acciones.error";
  if (error.codigo === "atencion") return `acciones.atencion.${error.detalle[0] ?? "ESTADO_NO_PERMITE"}`;
  if (error.codigo === "dato") return "acciones.dato-invalido";
  return error.estado === 409 ? "acciones.conflicto" : "acciones.error";
}

/** Cambia cuando el detalle avanza de estado: los formularios de acciones vuelven a empezar vacíos. */
export function versionDetalle(detalle: DetalleSolicitud): string {
  return `${detalle.resumen.estado}-${detalle.atencion.ingreso?.valor ?? ""}-${detalle.atencion.intentosFallidos.length}`;
}
