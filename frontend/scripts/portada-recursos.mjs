// Descarga los recursos de la portada del hospital y los guarda en public/portada/recursos/ para servirlos desde
// el propio Worker: el servidor del hospital los entrega sin caché (max-age=0) y las imágenes pesan 100 MB sin optimizar.
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

export const SITIO = "https://www.hosusana.gov.co";
export const RUTA_LOCAL = "/portada/recursos";
const AGENTE = { "User-Agent": "Mozilla/5.0" };
const ANCHO_MAXIMO = 1600;
const SIMULTANEAS = 6;

export const ES_IMAGEN = /\.(png|jpe?g|gif|svg|webp|ico)(?=[?#]|$)/i;
const CONVERTIBLE = /\.(png|jpe?g)(?=[?#]|$)/i;

export async function descargar(url) {
  const respuesta = await fetch(url, { headers: AGENTE });
  if (!respuesta.ok) throw new Error(`${url}: ${respuesta.status}`);
  return Buffer.from(await respuesta.arrayBuffer());
}

function nombreLocal(url, extension) {
  const base = path.basename(decodeURIComponent(new URL(url).pathname)).replace(/\.[^.]+$/, "");
  const limpio = base.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const huella = createHash("sha1").update(url).digest("hex").slice(0, 8);
  return `${limpio.slice(0, 40) || "recurso"}-${huella}${extension}`;
}

/** Ejecuta `tarea` sobre cada elemento con un máximo de descargas simultáneas. */
export async function enLotes(elementos, tarea) {
  const cola = [...elementos];
  const trabajadores = Array.from({ length: SIMULTANEAS }, async () => {
    for (let item = cola.shift(); item !== undefined; item = cola.shift()) await tarea(item);
  });
  await Promise.all(trabajadores);
}

export function crearAlmacen(salida) {
  const hechos = new Map();

  // Cada URL se procesa una sola vez, aunque varias partes de la página la usen.
  const unica = (url, trabajo) => {
    if (!hechos.has(url)) hechos.set(url, trabajo());
    return hechos.get(url);
  };

  async function guardar(carpeta, nombre, datos) {
    const destino = path.join(salida, "recursos", carpeta, nombre);
    await mkdir(path.dirname(destino), { recursive: true });
    await writeFile(destino, datos);
    return `${RUTA_LOCAL}/${carpeta}/${nombre}`;
  }

  async function copiarImagen(url) {
    const datos = await descargar(url);
    if (!CONVERTIBLE.test(url)) return guardar("img", nombreLocal(url, path.extname(new URL(url).pathname)), datos);
    const reducida = await sharp(datos).rotate().resize({ width: ANCHO_MAXIMO, withoutEnlargement: true }).webp({ quality: 78 }).toBuffer();
    return guardar("img", nombreLocal(url, ".webp"), reducida);
  }

  // El sitio referencia imágenes que ya no existen (404): esas quedan con su URL original.
  const imagen = (url) =>
    unica(url, () =>
      copiarImagen(url).catch((error) => {
        console.warn(`sin copiar: ${error.message}`);
        return url;
      }),
    );

  const script = (url) => unica(url, async () => guardar("js", nombreLocal(url, ".js"), await descargar(url)));

  // Las imágenes del CSS se localizan; las fuentes y lo demás quedan con URL absoluta (las fuentes necesitan CORS).
  const hoja = (url) =>
    unica(url, async () => {
      const texto = (await descargar(url)).toString("utf8");
      const referencias = [...new Set([...texto.matchAll(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g)].map((m) => m[2]))];
      const reemplazos = new Map();
      await enLotes(referencias, async (ref) => {
        if (/^(data:|#)/.test(ref)) return;
        const absoluta = new URL(ref, url).href;
        const local = absoluta.startsWith(SITIO) && ES_IMAGEN.test(absoluta) ? await imagen(absoluta) : absoluta;
        reemplazos.set(ref, local);
      });
      const reescrito = texto.replace(/url\(\s*(['"]?)([^'")]+)\1\s*\)/g, (m, _c, ref) => (reemplazos.has(ref) ? `url("${reemplazos.get(ref)}")` : m));
      return guardar("css", nombreLocal(url, ".css"), reescrito);
    });

  return { imagen, script, hoja };
}
