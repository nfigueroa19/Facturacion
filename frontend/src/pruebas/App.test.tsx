import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { ClienteContenido } from "../contenido/clienteContenido";
import { clientePaciente, contenido, montar, TEXTOS } from "./dobles";

async function ingresar() {
  await userEvent.type(await screen.findByLabelText(/Identificación de prueba/), "1000000001");
  await userEvent.type(screen.getByLabelText(/ID de prueba/), "PRUEBA1");
  await userEvent.click(screen.getByRole("button", { name: "Ingresar" }));
}

describe("App", () => {
  it("muestra el esqueleto mientras carga y luego los textos del backend", async () => {
    montar();
    expect(screen.getByRole("status")).toHaveTextContent("Cargando la prefactura");
    expect(await screen.findByRole("heading", { name: "Prefactura de prueba" })).toBeInTheDocument();
  });

  it("marca entre corchetes una clave que falta en contenido.json", async () => {
    montar();
    expect(await screen.findByText("[acceso.ayuda]")).toBeInTheDocument();
  });

  it("ofrece reintentar cuando el backend no responde", async () => {
    const obtener = vi.fn<ClienteContenido["obtenerTextos"]>().mockRejectedValueOnce(new Error("sin conexión")).mockResolvedValueOnce(TEXTOS);
    montar({ contenido: contenido(obtener) });
    await userEvent.click(await screen.findByRole("button", { name: "Intentar de nuevo" }));
    expect(await screen.findByRole("heading", { name: "Prefactura de prueba" })).toBeInTheDocument();
  });

  it("fuera del marco muestra al paciente el encabezado y el pie del sitio del hospital", async () => {
    montar();
    expect(await screen.findByRole("navigation", { name: "Menú del portal" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Ruta de navegación" })).toHaveTextContent("Prefactura de prueba");
    expect(screen.getByRole("contentinfo")).toHaveTextContent("Sede San Camilo");
  });

  it("la raíz es la portada del hospital en un iframe aislado, sin pedir los textos del trámite", () => {
    montar({ ruta: "/" });
    const portada = screen.getByTitle("Portada del Hospital Susana López de Valencia");
    expect(portada).toHaveAttribute("src", "/portada/copia");
    expect(portada.getAttribute("sandbox")).not.toContain("allow-same-origin");
  });

  it("una ruta desconocida también muestra la portada", () => {
    montar({ ruta: "/no-existe" });
    expect(screen.getByTitle("Portada del Hospital Susana López de Valencia")).toBeInTheDocument();
  });

  it("el menú lleva a cada módulo y marca el actual", async () => {
    montar({ ruta: "/callcenter" });
    const menu = await screen.findByRole("navigation", { name: "Menú del portal" });
    const rutas = Object.fromEntries(within(menu).getAllByRole("link").map((enlace) => [enlace.textContent, enlace.getAttribute("href")]));
    expect(rutas).toEqual({ Inicio: "/", Prefactura: "/prefactura", "Call center": "/callcenter", Facturador: "/facturador", Digiturno: "/digiturno" });
    expect(within(menu).getByRole("link", { name: "Call center" })).toHaveAttribute("aria-current", "page");
  });

  it("cada módulo del personal lleva el encabezado del hospital y su nombre en la ruta de navegación", async () => {
    montar({ ruta: "/digiturno" });
    expect(await screen.findByRole("navigation", { name: "Menú del portal" })).toBeInTheDocument();
    expect(screen.getByRole("navigation", { name: "Ruta de navegación" })).toHaveTextContent("Digiturno de prueba");
  });

  it("navegar desde el menú no recarga la página y vuelve a la portada con Inicio", async () => {
    montar({ ruta: "/prefactura" });
    const menu = await screen.findByRole("navigation", { name: "Menú del portal" });
    await userEvent.click(within(menu).getByRole("link", { name: "Facturador" }));
    expect(window.location.pathname).toBe("/facturador");
    await userEvent.click(within(await screen.findByRole("navigation", { name: "Menú del portal" })).getByRole("link", { name: "Inicio" }));
    expect(screen.getByTitle("Portada del Hospital Susana López de Valencia")).toBeInTheDocument();
  });

  it("valida los campos vacíos con el mensaje de contenido.json sin llamar al backend", async () => {
    const paciente = clientePaciente();
    montar({ clientes: { paciente } });
    await userEvent.click(await screen.findByRole("button", { name: "Ingresar" }));
    expect(screen.getAllByText("Dato obligatorio de prueba")).toHaveLength(2);
    expect(paciente.iniciarSesion).not.toHaveBeenCalled();
  });

  it("avisa cuando la identificación y el ID de acceso no coinciden con una cita", async () => {
    montar({ clientes: { paciente: clientePaciente({ iniciarSesion: () => Promise.resolve(null) }) } });
    await ingresar();
    expect(await screen.findByRole("alert")).toHaveTextContent("Credenciales erradas de prueba");
  });

  it("con credenciales válidas abre el primer paso de la prefactura", async () => {
    const paciente = clientePaciente();
    montar({ clientes: { paciente } });
    await ingresar();
    expect(paciente.iniciarSesion).toHaveBeenCalledWith("1000000001", "PRUEBA1");
    expect(await screen.findByRole("heading", { name: "[datos.titulo]" })).toBeInTheDocument();
  });
});
