import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ClientePaciente } from "../api/clientePaciente";
import type { EstadoCopago } from "../api/tipos";
import { clientePaciente, llenarPagador, montar, PAGINA_1CERO1, PAGO_APROBADO, PREFACTURA, SIN_PAGO } from "./dobles";

const conSoportes = () => Promise.resolve({ ...PREFACTURA, soportes: ["AUTORIZACION" as const, "ORDEN_MEDICA" as const] });
const EN_CURSO: EstadoCopago = { estado: "EN_CURSO", pago: null, url: null };

async function irAlCopago(cambios: Partial<ClientePaciente> = {}) {
  const paciente = clientePaciente({ prefactura: conSoportes, ...cambios });
  montar({ clientes: { paciente } });
  await userEvent.type(await screen.findByLabelText(/Identificación de prueba/), "1000000001");
  await userEvent.type(screen.getByLabelText(/ID de prueba/), "PRUEBA1");
  await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));
  await userEvent.type(await screen.findByLabelText(/Nombre del padre/), "Padre");
  await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
  await userEvent.click(await screen.findByRole("button", { name: "Continuar" }));
  await screen.findByRole("heading", { name: "[resumen.titulo]" });
  await userEvent.click(screen.getByRole("button", { name: "Continuar" }));
  await screen.findByRole("heading", { name: "[copago.titulo]" });
  return paciente;
}

describe("Copago con la pasarela de 1cero1", () => {
  it("crea el cobro con los datos del pagador y ofrece la página de 1cero1 en otra pestaña mientras espera", async () => {
    const esperarPagoCopago = vi.fn<ClientePaciente["esperarPagoCopago"]>(() => new Promise(() => {}));
    const paciente = await irAlCopago({ esperarPagoCopago });
    await llenarPagador();
    const aviso = await screen.findByRole("dialog");
    expect(within(aviso).getByText("[copago.aviso.titulo]")).toBeInTheDocument();
    const enlace = within(aviso).getByRole("link", { name: "[copago.abierto.ir]" });
    expect(enlace).toHaveAttribute("href", PAGINA_1CERO1);
    expect(enlace).toHaveAttribute("target", "_blank");
    expect(enlace).toHaveAttribute("rel", "noopener noreferrer");
    await userEvent.click(within(aviso).getByRole("button", { name: "[copago.aviso.volver]" }));
    expect(await screen.findByRole("status")).toHaveTextContent("[copago.esperando]");
    expect(screen.getByRole("link", { name: "[copago.abierto.ir]" })).toHaveAttribute("href", PAGINA_1CERO1);
    expect(paciente.iniciarPagoCopago).toHaveBeenCalledWith("token", {
      tipoDocumento: "CEDULA_CIUDADANIA",
      identificacion: "1000000001",
      nombre: "Pagador de prueba",
      email: "pagador@example.com",
      telefono: "3000000000",
    });
  });

  it("al quedar aprobado muestra el pago y permite enviar la solicitud", async () => {
    await irAlCopago();
    await llenarPagador();
    expect(await screen.findByText("[copago.pagado]")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Enviar solicitud" })).toBeInTheDocument();
  });

  it("si 1cero1 no aprueba, vuelve al formulario con el aviso para intentar de nuevo", async () => {
    await irAlCopago({ esperarPagoCopago: vi.fn(() => Promise.resolve(SIN_PAGO)) });
    await llenarPagador();
    expect(await screen.findByRole("alert")).toHaveTextContent("[copago.no-aprobado]");
    expect(screen.getByRole("button", { name: "[copago.pagador.continuar]" })).toBeInTheDocument();
  });

  it("si la espera termina sin respuesta final, avisa que no pague otra vez y permite verificar", async () => {
    const esperarPagoCopago = vi.fn<ClientePaciente["esperarPagoCopago"]>().mockResolvedValueOnce(EN_CURSO).mockResolvedValueOnce(PAGO_APROBADO);
    await irAlCopago({ esperarPagoCopago });
    await llenarPagador();
    await userEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "[copago.aviso.volver]" }));
    expect(await screen.findByRole("status")).toHaveTextContent("[copago.sin-confirmar]");
    expect(screen.getByRole("link", { name: "[copago.abierto.ir]" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "[copago.verificar]" }));
    expect(await screen.findByText("[copago.pagado]")).toBeInTheDocument();
  });
});

describe("Copago con un intento anterior o con la pasarela caída", () => {
  it("mientras consulta si ya hay un pago, deshabilita volver y pagar en ventanilla", async () => {
    let responder: (estado: EstadoCopago) => void = () => {};
    await irAlCopago({ estadoCopago: vi.fn(() => new Promise<EstadoCopago>((resolver) => (responder = resolver))) });
    expect(screen.getByRole("button", { name: "[pasos.volver]" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Pagar en ventanilla" })).toBeDisabled();
    responder(SIN_PAGO);
    expect(await screen.findByRole("button", { name: "[copago.pagador.continuar]" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "[pasos.volver]" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Pagar en ventanilla" })).toBeEnabled();
  });

  it("un pago en curso de otra sesión no ofrece crear otro cobro", async () => {
    const paciente = await irAlCopago({ estadoCopago: vi.fn(() => Promise.resolve(EN_CURSO)), esperarPagoCopago: vi.fn(() => new Promise<EstadoCopago>(() => {})) });
    expect(await screen.findByRole("status")).toHaveTextContent("[copago.en-curso]");
    expect(screen.queryByRole("button", { name: "[copago.pagador.continuar]" })).not.toBeInTheDocument();
    expect(paciente.iniciarPagoCopago).not.toHaveBeenCalled();
  });

  it("marca los campos que el backend rechazó y valida el formato antes de enviar", async () => {
    const iniciarPagoCopago = vi.fn<ClientePaciente["iniciarPagoCopago"]>().mockResolvedValue({ tipo: "invalido", errores: ["TELEFONO"] });
    await irAlCopago({ iniciarPagoCopago });
    await llenarPagador("sin-arroba");
    expect(await screen.findByText("[copago.pagador.campo.email.error]")).toBeInTheDocument();
    expect(iniciarPagoCopago).not.toHaveBeenCalled();
    await userEvent.clear(screen.getByLabelText(/copago\.pagador\.campo\.email\]/));
    await userEvent.type(screen.getByLabelText(/copago\.pagador\.campo\.email\]/), "pagador@example.com");
    await userEvent.click(screen.getByRole("button", { name: "[copago.pagador.continuar]" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("[copago.pagador.rechazado]");
    expect(screen.getByText("[copago.pagador.campo.telefono.error]")).toBeInTheDocument();
  });

  it("sin pasarela disponible indica pagar en ventanilla y deja enviar sin pagar", async () => {
    await irAlCopago({ iniciarPagoCopago: vi.fn(() => Promise.resolve({ tipo: "impedido" as const, motivo: "pasarela-no-disponible" as const })) });
    await llenarPagador();
    expect(await screen.findByRole("status")).toHaveTextContent("[copago.no-disponible]");
    expect(screen.getByRole("button", { name: "Pagar en ventanilla" })).toBeInTheDocument();
  });

  it("un pago ya registrado en otra pestaña aparece al abrir el paso", async () => {
    await irAlCopago({ estadoCopago: vi.fn(() => Promise.resolve(PAGO_APROBADO)) });
    expect(await screen.findByText("[copago.pagado]")).toBeInTheDocument();
  });
});
