// El backend vive en el mismo repositorio y es dueño del contrato; sus pruebas fijan la forma de cada DTO.
import { afterEach, describe, expect, it, vi } from "vitest";
import { clientePacienteHttp } from "../api/clientePaciente";
import type { EstadoCopago, Pagador } from "../api/tipos";

const PAGADO: EstadoCopago = { estado: "PAGADO", pago: { referencia: "CUS-1", valorPesos: 5000, fecha: "2026-12-11T13:00:00Z" }, url: null };
const EN_CURSO: EstadoCopago = { estado: "EN_CURSO", pago: null, url: null };
const PAGADOR: Pagador = { tipoDocumento: "CEDULA_CIUDADANIA", identificacion: "1000000001", nombre: "Pagador", email: "p@example.com", telefono: "3000000000" };
const pausa = vi.fn(() => Promise.resolve());

function responderEnOrden(...respuestas: Response[]) {
  const ultima = respuestas.at(-1);
  const pedir = vi.fn(() => Promise.resolve(respuestas.length > 1 ? (respuestas.shift() ?? new Response()) : (ultima?.clone() ?? new Response())));
  vi.stubGlobal("fetch", pedir);
  return pedir;
}

const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });
const cliente = () => clientePacienteHttp("http://backend.prueba", pausa);

afterEach(() => {
  vi.unstubAllGlobals();
  pausa.mockClear();
});

describe("esperarPagoCopago", () => {
  it("consulta el estado con el token hasta que el pago queda registrado", async () => {
    const pedir = responderEnOrden(json(EN_CURSO), json(EN_CURSO), json(PAGADO));
    await expect(cliente().esperarPagoCopago("token", new AbortController().signal)).resolves.toEqual(PAGADO);
    expect(pedir).toHaveBeenCalledTimes(3);
    expect(pedir).toHaveBeenCalledWith("http://backend.prueba/api/paciente/copago", expect.objectContaining({ method: "GET" }));
    expect(pausa).toHaveBeenCalledTimes(2);
  });

  it("deja de consultar tras 120 intentos y devuelve el último estado", async () => {
    const pedir = responderEnOrden(json(EN_CURSO));
    await expect(cliente().esperarPagoCopago("token", new AbortController().signal)).resolves.toEqual(EN_CURSO);
    expect(pedir).toHaveBeenCalledTimes(120);
  });

  it("se detiene si la pantalla cancela la espera", async () => {
    const control = new AbortController();
    responderEnOrden(json(EN_CURSO));
    pausa.mockImplementationOnce(() => {
      control.abort();
      return Promise.resolve();
    });
    await expect(cliente().esperarPagoCopago("token", control.signal)).rejects.toThrow();
  });
});

describe("iniciarPagoCopago", () => {
  it("envía el pagador y entrega la página de 1cero1", async () => {
    const pedir = responderEnOrden(json({ url: "https://www.1cero1pay.com/pago/x" }));
    await expect(cliente().iniciarPagoCopago("token", PAGADOR)).resolves.toEqual({ tipo: "abierto", url: "https://www.1cero1pay.com/pago/x" });
    expect(pedir).toHaveBeenCalledWith("http://backend.prueba/api/paciente/copago/pago", expect.objectContaining({ method: "POST", body: JSON.stringify(PAGADOR) }));
  });

  it("traduce los campos inválidos y los impedimentos del backend", async () => {
    responderEnOrden(json({ errores: ["EMAIL"] }, 422));
    await expect(cliente().iniciarPagoCopago("token", PAGADOR)).resolves.toEqual({ tipo: "invalido", errores: ["EMAIL"] });
    responderEnOrden(json({ error: "pago-en-curso" }, 409));
    await expect(cliente().iniciarPagoCopago("token", PAGADOR)).resolves.toEqual({ tipo: "impedido", motivo: "pago-en-curso" });
    responderEnOrden(json({ error: "no-editable" }, 409));
    await expect(cliente().iniciarPagoCopago("token", PAGADOR)).rejects.toThrow("HTTP 409 no-editable");
  });
});
