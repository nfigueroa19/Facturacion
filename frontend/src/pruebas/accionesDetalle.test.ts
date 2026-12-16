import { describe, expect, it } from "vitest";
import { ErrorApi } from "../api/http";
import { claveDeError } from "../pantallas/facturador/accionesDetalle";

describe("claveDeError", () => {
  it("usa el motivo de atención que manda el backend", () => {
    expect(claveDeError(new ErrorApi(422, "atencion", { detalle: ["SIN_INGRESO"] }))).toBe("acciones.atencion.SIN_INGRESO");
  });

  it("sin motivo de atención cae en el estado que no lo permite", () => {
    expect(claveDeError(new ErrorApi(422, "atencion", {}))).toBe("acciones.atencion.ESTADO_NO_PERMITE");
  });

  it("distingue dato inválido, conflicto y error genérico", () => {
    expect(claveDeError(new ErrorApi(400, "dato", null))).toBe("acciones.dato-invalido");
    expect(claveDeError(new ErrorApi(409, null, null))).toBe("acciones.conflicto");
    expect(claveDeError(new ErrorApi(500, null, null))).toBe("acciones.error");
    expect(claveDeError(new Error("red"))).toBe("acciones.error");
  });
});
