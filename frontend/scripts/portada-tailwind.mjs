// El sitio del hospital compila Tailwind en el navegador (CDN de desarrollo): hasta que termina, la página se ve sin
// estilos y las transiciones arrancan tarde. Aquí se ejecuta ese mismo compilador en jsdom, sobre la copia, y se
// guarda el CSS que genera para servirlo ya hecho.
import jsdom from "jsdom";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { RUTA_LOCAL } from "./portada-recursos.mjs";

const { JSDOM, VirtualConsole, requestInterceptor } = jsdom;
const ORIGEN = "http://portada.local";
const ESPERA_MS = 2500;
const SALIDA_CSS = "tailwind-precompilado.css";

// Solo se cargan los scripts de Tailwind (compilador y configuración), desde el disco. Todo lo demás responde 404:
// el resto de la página no se ejecuta ni sale a la red.
const desdeDisco = (publico) =>
  requestInterceptor(async (peticion) => {
    const { pathname } = new URL(peticion.url);
    if (!/tailwind/i.test(pathname)) return new Response("", { status: 404 });
    return new Response(await readFile(path.join(publico, pathname)), { headers: { "Content-Type": "text/javascript" } });
  });

/** Devuelve la ruta pública del CSS generado, o null si el compilador no produjo estilos. */
export async function precompilarTailwind(salida) {
  const html = await readFile(path.join(salida, "copia.html"), "utf8");
  const silencio = new VirtualConsole();
  const dom = new JSDOM(html, {
    url: `${ORIGEN}/portada/copia`,
    runScripts: "dangerously",
    resources: { interceptors: [desdeDisco(path.dirname(salida))] },
    virtualConsole: silencio,
  });
  await new Promise((resolver) => setTimeout(resolver, ESPERA_MS));
  const css = [...dom.window.document.querySelectorAll("style")]
    .map((estilo) => estilo.textContent)
    .filter((texto) => texto.includes("--tw-"))
    .join("\n");
  dom.window.close();
  if (css === "") return null;
  await mkdir(path.join(salida, "recursos", "css"), { recursive: true });
  await writeFile(path.join(salida, "recursos", "css", SALIDA_CSS), css);
  return `${RUTA_LOCAL}/css/${SALIDA_CSS}`;
}
