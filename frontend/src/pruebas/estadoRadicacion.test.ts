import { describe, expect, it } from "vitest";
import type { PrefacturaPaciente } from "../api/tipos";
import { estadoInicial, pasoAnterior, reducirRadicacion, siguientePaso, type EstadoRadicacion } from "../pantallas/paciente/estadoRadicacion";
import { PREFACTURA } from "./dobles";

const prefactura = (copagoPesos: number | null): PrefacturaPaciente => ({ ...PREFACTURA, cita: { ...PREFACTURA.cita, copagoPesos } });

const en = (estado: EstadoRadicacion, cambios: Partial<EstadoRadicacion>): EstadoRadicacion => ({ ...estado, ...cambios });
const conAmbosSoportes = new Set(["AUTORIZACION", "ORDEN_MEDICA"] as const);

describe("pasos de la radicación", () => {
  it("agrega el copago al final solo si la cita lo tiene", () => {
    expect(estadoInicial(prefactura(null)).pasos).toEqual(["datos", "soportes", "resumen"]);
    expect(estadoInicial(prefactura(15000)).pasos).toEqual(["datos", "soportes", "resumen", "copago"]);
  });

  it("no avanza desde soportes mientras falte un PDF", () => {
    const estado = en(estadoInicial(prefactura(null)), { paso: "soportes", cargados: new Set(["AUTORIZACION"]) });
    expect(siguientePaso(estado)).toEqual({ tipo: "avisar", aviso: "soportes.faltan" });
    expect(siguientePaso(en(estado, { cargados: conAmbosSoportes }))).toMatchObject({ tipo: "ir", paso: "resumen" });
  });

  it("envía en el último paso y, al corregir, regresa a la revisión", () => {
    const inicial = estadoInicial(prefactura(15000));
    expect(siguientePaso(en(inicial, { paso: "copago" }))).toEqual({ tipo: "enviar" });
    expect(siguientePaso(en(inicial, { corrigiendo: true }))).toMatchObject({ tipo: "ir", paso: "resumen" });
    expect(pasoAnterior(en(inicial, { paso: "soportes", corrigiendo: true }))).toBe("resumen");
    expect(pasoAnterior(en(inicial, { paso: "soportes" }))).toBe("datos");
  });

  it("ante el rechazo del servidor lleva primero a los datos y después a los soportes faltantes", () => {
    const inicial = en(estadoInicial(prefactura(null)), { paso: "resumen", cargados: conAmbosSoportes });
    const conErrores = reducirRadicacion(inicial, { tipo: "invalida", errores: { correo: "FORMATO" }, soportesFaltantes: [] });
    expect(conErrores).toMatchObject({ paso: "datos", aviso: "envio.datos-invalidos", corrigiendo: true });
    const sinOrden = reducirRadicacion(inicial, { tipo: "invalida", errores: {}, soportesFaltantes: ["ORDEN_MEDICA"] });
    expect(sinOrden).toMatchObject({ paso: "soportes", aviso: "soportes.faltan", corrigiendo: true });
    expect([...sinOrden.cargados]).toEqual(["AUTORIZACION"]);
  });

  it("al editar un campo borra el error que el servidor había marcado en él", () => {
    const estado = en(estadoInicial(prefactura(null)), { erroresServidor: { correo: "FORMATO", nombre: "FALTA" } });
    const editado = reducirRadicacion(estado, { tipo: "cambiar-valor", clave: "correo", valor: "a@b.co" });
    expect(editado.erroresServidor).toEqual({ nombre: "FALTA" });
    expect(editado.valores).toEqual({ correo: "a@b.co" });
  });
});
