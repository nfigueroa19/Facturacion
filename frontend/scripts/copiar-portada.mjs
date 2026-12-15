// Genera public/portada/copia.html a partir de la portada pública del hospital.
// Uso (desde frontend/): node scripts/copiar-portada.mjs
// Usa jsdom, que llega como dependencia de vitest. Los datos de la copia no cambian solos: se vuelve a correr para actualizarla.
import { JSDOM } from "jsdom";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const SITIO = "https://www.hosusana.gov.co";
const SALIDA = path.resolve("public/portada");
const AGENTE = { "User-Agent": "Mozilla/5.0" };
const PORTAL = "/";
const PORTADA = "/portada/";

// Scripts del sitio que la copia conserva. El resto (SharePoint, GTM, traductor, buscador, blog) depende de servicios
// del hospital que no responden desde otro dominio.
const CLASICOS = ["jquery-3.2.1", "Tailwind/tailwind", "splide.min.js", "nav/nav.js", "home/main.js", "hospital.js"];
const MODULOS = ["tabsHome/main.js", "videoYoutube/youtube_lite.js", "videoYoutube/youtube.js", "PopupHomeTailwind/popUpHome.js"];

const absoluta = (url) => new URL(url, `${SITIO}/`).href;

async function descargar(url) {
  const respuesta = await fetch(url, { headers: AGENTE });
  if (!respuesta.ok) throw new Error(`${url}: ${respuesta.status}`);
  return respuesta.text();
}

function depurarScripts(documento) {
  for (const script of documento.querySelectorAll("script")) {
    const src = script.getAttribute("src") ?? "";
    const esModulo = MODULOS.some((parte) => src.includes(parte));
    const esClasico = CLASICOS.some((parte) => src.includes(parte));
    if (!esModulo && !esClasico) script.remove();
  }
  documento.querySelectorAll("noscript, #SPThemeHideForms, link[rel=alternate], link[rel=canonical]").forEach((e) => e.remove());
}

// Los módulos de otro dominio exigen CORS y el sitio no lo envía: se copian a recursos/ y se sirven desde aquí.
async function copiarModulos(documento) {
  for (const script of documento.querySelectorAll("script[type=module]")) {
    const origen = absoluta(script.getAttribute("src"));
    const relativa = new URL(origen).pathname.split("/").map(decodeURIComponent).join("/");
    const destino = path.join(SALIDA, "recursos", relativa);
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, await descargar(origen));
    script.setAttribute("src", `./recursos${encodeURI(relativa)}`);
  }
}

function absolutizar(documento) {
  for (const [selector, atributo] of [["[src]", "src"], ["[href]", "href"], ["[poster]", "poster"]]) {
    for (const elemento of documento.querySelectorAll(selector)) {
      const valor = elemento.getAttribute(atributo);
      if (valor === null || valor.startsWith("#") || /^(mailto|tel|javascript|data):/.test(valor)) continue;
      if (atributo === "src" && elemento.localName === "script" && valor.startsWith("./recursos")) continue;
      elemento.setAttribute(atributo, absoluta(valor));
    }
  }
}

// Toda la barra de navegación, salvo Inicio, lleva al portal. Los enlaces del cuerpo y del pie siguen apuntando al sitio real.
function redirigirMenu(documento) {
  for (const enlace of documento.querySelectorAll("nav.menu a")) {
    const esInicio = enlace.textContent.trim() === "Inicio" || enlace.querySelector("img") !== null;
    enlace.setAttribute("href", esInicio ? PORTADA : PORTAL);
    enlace.removeAttribute("target");
  }
  for (const logo of documento.querySelectorAll("header a[href='https://www.hosusana.gov.co/']")) {
    if (logo.querySelector("img") !== null) logo.setAttribute("href", PORTADA);
  }
}

const dom = new JSDOM(await descargar(`${SITIO}/`));
const documento = dom.window.document;
depurarScripts(documento);
await copiarModulos(documento);
absolutizar(documento);
redirigirMenu(documento);
documento.head.insertAdjacentHTML("afterbegin", '<base target="_top"><meta name="robots" content="noindex, nofollow">');
documento.querySelectorAll("form").forEach((f) => {
  f.removeAttribute("action");
  f.setAttribute("onsubmit", "return false");
});
await mkdir(SALIDA, { recursive: true });
const html = dom.serialize().replace(/^<!DOCTYPE[^>]*>/i, "<!DOCTYPE html>");
await writeFile(path.join(SALIDA, "copia.html"), html);
console.log(`copia.html: ${html.length} caracteres`);
