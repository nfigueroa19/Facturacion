// Genera public/portada/copia.html a partir de la portada pública del hospital.
// Uso (desde frontend/): node scripts/copiar-portada.mjs
// Usa jsdom, que llega como dependencia de vitest, y sharp para reducir las imágenes. Los datos de la copia no cambian
// solos: se vuelve a correr para actualizarla.
import { JSDOM } from "jsdom";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ES_IMAGEN, SITIO, crearAlmacen, descargar, enLotes } from "./portada-recursos.mjs";
import { precompilarTailwind } from "./portada-tailwind.mjs";

const SALIDA = path.resolve("public/portada");
const INICIO = "/";
const MODULOS_PORTAL = [
  ["Prefactura", "/prefactura"],
  ["Call center", "/callcenter"],
  ["Facturador", "/facturador"],
  ["Digiturno", "/digiturno"],
];

// Scripts del sitio que la copia conserva. El resto (SharePoint, GTM, traductor, buscador, blog) depende de servicios
// del hospital que no responden desde otro dominio.
const CLASICOS = ["jquery-3.2.1", "Tailwind/tailwind", "splide.min.js", "nav/nav.js", "home/main.js", "hospital.js"];
const MODULOS = ["tabsHome/main.js", "videoYoutube/youtube_lite.js", "videoYoutube/youtube.js", "PopupHomeTailwind/popUpHome.js"];
// Las primeras imágenes (logo, banner principal) cargan de inmediato; el resto espera a que se acerquen a la pantalla.
const IMAGENES_INMEDIATAS = 6;

const absoluta = (url) => new URL(url, `${SITIO}/`).href;
const esDelSitio = (url) => url.startsWith(SITIO) || url.startsWith("https://code.jquery.com/");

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

// CSS y scripts clásicos del hospital pasan a servirse desde aquí, con caché del borde de Cloudflare.
async function localizarCssYScripts(documento, almacen) {
  const hojas = [...documento.querySelectorAll("link[rel=stylesheet]")].filter((e) => esDelSitio(e.href));
  const scripts = [...documento.querySelectorAll("script[src]:not([type=module])")].filter((e) => esDelSitio(e.src));
  await enLotes(hojas, async (e) => e.setAttribute("href", await almacen.hoja(e.href)));
  await enLotes(scripts, async (e) => {
    e.setAttribute("src", await almacen.script(e.src));
    e.removeAttribute("integrity");
  });
}

// La barra de navegación lleva a los módulos del portal. Inicio y el logo llevan a la portada del portal.
function reemplazarMenu(documento) {
  const lista = documento.querySelector("nav.menu > ul");
  lista.querySelectorAll(":scope > li").forEach((li) => {
    if (li.id !== "escudoNav" && li.textContent.trim() !== "Inicio") li.remove();
  });
  lista.querySelectorAll("a").forEach((enlace) => enlace.setAttribute("href", INICIO));
  for (const [texto, ruta] of MODULOS_PORTAL) lista.insertAdjacentHTML("beforeend", `<li><a href="${ruta}">${texto}</a></li>`);
  for (const logo of documento.querySelectorAll("header a[href='https://www.hosusana.gov.co/']")) {
    if (logo.querySelector("img") !== null) logo.setAttribute("href", INICIO);
  }
}

// El video de 51 MB empezaba a bajar con la página y competía con las imágenes: ahora arranca al llegar a él.
function diferirVideo(documento) {
  for (const video of documento.querySelectorAll("video[src]")) {
    video.setAttribute("data-src", video.getAttribute("src"));
    video.removeAttribute("src");
    video.removeAttribute("autoplay");
    video.setAttribute("preload", "none");
  }
  documento.body.insertAdjacentHTML(
    "beforeend",
    `<script>document.querySelectorAll("video[data-src]").forEach(function(v){new IntersectionObserver(function(e,o){if(e[0].isIntersecting){v.src=v.dataset.src;v.play().catch(function(){});o.disconnect()}}).observe(v)})</script>`,
  );
}

// corev15.css de SharePoint deja body con overflow hidden y confía en que un script de SharePoint (que no se copia)
// fije el alto del contenedor s4-workspace. Sin él la página no tendría scroll.
function restaurarScroll(documento) {
  documento.head.insertAdjacentHTML(
    "beforeend",
    "<style>html,body{height:auto!important;overflow-y:auto!important}#s4-workspace{height:auto!important;overflow:visible!important}</style>",
  );
}

function cargarImagenesDespues(documento) {
  [...documento.querySelectorAll("img")].slice(IMAGENES_INMEDIATAS).forEach((img) => {
    img.setAttribute("loading", "lazy");
    img.setAttribute("decoding", "async");
  });
}

// Pasada de texto sobre el HTML ya serializado: alcanza también los fondos en `style` y los atributos data-*.
async function localizarImagenes(html, almacen) {
  const patron = /https:\/\/www\.hosusana\.gov\.co\/[^"'()\s<>\\]+/g;
  const urls = [...new Set((html.match(patron) ?? []).filter((url) => ES_IMAGEN.test(url)))];
  const locales = new Map();
  await enLotes(urls, async (url) => locales.set(url, await almacen.imagen(url)));
  return html.replace(patron, (url) => locales.get(url) ?? url);
}

const dom = new JSDOM((await descargar(`${SITIO}/`)).toString("utf8"));
const documento = dom.window.document;
const almacen = crearAlmacen(SALIDA);
depurarScripts(documento);
await copiarModulos(documento);
absolutizar(documento);
await localizarCssYScripts(documento, almacen);
reemplazarMenu(documento);
diferirVideo(documento);
cargarImagenesDespues(documento);
restaurarScroll(documento);
documento.head.insertAdjacentHTML("afterbegin", '<base target="_top"><meta name="robots" content="noindex, nofollow">');
documento.querySelectorAll("form").forEach((f) => {
  f.removeAttribute("action");
  f.setAttribute("onsubmit", "return false");
});
await mkdir(SALIDA, { recursive: true });
let html = dom.serialize().replace(/^<!DOCTYPE[^>]*>/i, "<!DOCTYPE html>");
html = await localizarImagenes(html, almacen);
const archivo = path.join(SALIDA, "copia.html");
await writeFile(archivo, html);

// Con el CSS de Tailwind ya generado la página se ve estilada desde el primer pintado, sin esperar al compilador del navegador.
const hojaTailwind = await precompilarTailwind(SALIDA);
if (hojaTailwind !== null) {
  html = html.replace("</head>", `<link rel="stylesheet" href="${hojaTailwind}"></head>`);
  await writeFile(archivo, html);
}
console.log(`copia.html: ${html.length} caracteres; tailwind precompilado: ${hojaTailwind ?? "no"}`);
