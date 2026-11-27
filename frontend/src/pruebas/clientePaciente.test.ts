// El backend vive en el mismo repositorio y es dueño del contrato; sus pruebas fijan la forma de cada DTO.
import { afterEach, describe, expect, it, vi } from "vitest";
import { clientePacienteHttp } from "../api/clientePaciente";
import type { Pago } from "../api/tipos";
import { PREFACTURA } from "./dobles";

const PAGO: Pago = { referencia: "tx-1", valorPesos: 5000, fecha: "2026-11-27T13:00:00Z" };
const pausa = vi.fn(() => Promise.resolve());

function responderEnOrden(...pagos: (Pago | null)[]) {
  const pedir = vi.fn(() => Promise.resolve(new Response(JSON.stringify({ ...PREFACTURA, pago: pagos.shift() ?? null }))));
  vi.stubGlobal("fetch", pedir);
  return pedir;
}

describe("esperarPagoCopago", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    pausa.mockClear();
  });

  it("consulta la prefactura con el token hasta que el backend registra el pago", async () => {
    const pedir = responderEnOrden(null, null, PAGO);
    await expect(clientePacienteHttp("http://backend.prueba", pausa).esperarPagoCopago("token")).resolves.toEqual(PAGO);
    expect(pedir).toHaveBeenCalledTimes(3);
    expect(pedir).toHaveBeenCalledWith("http://backend.prueba/api/paciente/prefactura", expect.objectContaining({ method: "GET" }));
    expect(pausa).toHaveBeenCalledTimes(2);
  });

  it("devuelve null tras 10 consultas sin pago", async () => {
    const pedir = responderEnOrden();
    await expect(clientePacienteHttp("http://backend.prueba", pausa).esperarPagoCopago("token")).resolves.toBeNull();
    expect(pedir).toHaveBeenCalledTimes(10);
    expect(pausa).toHaveBeenCalledTimes(9);
  });
});
