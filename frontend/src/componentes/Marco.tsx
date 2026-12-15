import { ChevronRight, House } from "lucide-react";
import type { ReactNode } from "react";
import { textoDe, useContenido } from "../contenido/ContenidoContexto";
import { estaIncrustado } from "../incrustacion";
import { LogoInstitucional } from "./LogoInstitucional";
import { MIGA } from "./sitio-hospital/datosSitio";
import { EncabezadoSitio } from "./sitio-hospital/EncabezadoSitio";
import { PieSitio } from "./sitio-hospital/PieSitio";

const NOMBRE_RESPALDO = "Hospital Susana López de Valencia";

export type Superficie = "paciente" | "facturador" | "callcenter" | "digiturno";

/** Paciente: el trámite con el aspecto del sitio del hospital (DESIGN.md 5.2). Personal: barra azul y ancho de herramienta (5.3). */
export function Marco({ superficie, children }: { superficie: Superficie; children: ReactNode }) {
  if (superficie !== "paciente") return <MarcoPersonal superficie={superficie}>{children}</MarcoPersonal>;
  if (estaIncrustado()) return <MarcoIncrustado>{children}</MarcoIncrustado>;
  return <MarcoSitioHospital>{children}</MarcoSitioHospital>;
}

/** Tarjeta del trámite con el ancho del formulario de 1cero1: hasta 1280 px en el contenedor de 1536 px del sitio. */
function Tramite({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto w-full max-w-[1280px]">
      <div className="tarjeta-tramite">{children}</div>
    </div>
  );
}

/**
 * Dentro del sitio del hospital solo va el trámite: la página anfitriona ya tiene encabezado y pie.
 * Sin alto mínimo de pantalla, para que el alto que se avisa al hospital sea el del contenido.
 */
function MarcoIncrustado({ children }: { children: ReactNode }) {
  return (
    <main className="px-1 py-2">
      <Tramite>{children}</Tramite>
    </main>
  );
}

/**
 * Fuera del marco (sitio de pruebas) el portal pone una copia del encabezado, la miga de pan y el pie del sitio del
 * hospital, para mostrar cómo quedará la página final. Copia de www.hosusana.gov.co revisada el 2026-12-15.
 */
function MarcoSitioHospital({ children }: { children: ReactNode }) {
  const { estado } = useContenido();
  const titulo = estado.tipo === "listo" ? textoDe(estado.textos, "prefactura.titulo") : null;
  return (
    <div className="flex min-h-dvh flex-col bg-white">
      <EncabezadoSitio />
      <main className="my-10 min-h-[50vh] w-full flex-1 px-6">
        <div className="mx-auto flex flex-col gap-6 lg:container">
          <nav aria-label="Ruta de navegación" className="flex flex-wrap items-center gap-x-2 gap-y-1 self-start rounded-lg border border-gray-200 bg-[#f2f2f2] px-5 py-3 text-sm font-semibold text-[#444]">
            <House size={16} aria-hidden="true" className="text-[#128b37]" />
            {MIGA.map((enlace) => (
              <span key={enlace.href} className="flex items-center gap-2">
                <a href={enlace.href} className="hover:text-[#128b37]">
                  {enlace.texto}
                </a>
                <ChevronRight size={14} aria-hidden="true" />
              </span>
            ))}
            {titulo !== null && <span aria-current="page">{titulo}</span>}
          </nav>
          {/* Título de la página anfitriona. No es encabezado: el h1 del trámite está en la tarjeta. */}
          {titulo !== null && <p className="text-center text-lg font-bold text-[#444] lg:text-2xl">{titulo}</p>}
          <Tramite>{children}</Tramite>
        </div>
      </main>
      <PieSitio />
    </div>
  );
}

function MarcoPersonal({ superficie, children }: { superficie: Superficie; children: ReactNode }) {
  const { estado } = useContenido();
  const nombre = estado.tipo === "listo" ? textoDe(estado.textos, "institucion.nombre") : NOMBRE_RESPALDO;
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="bg-brand-navy text-white">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-4 py-3 sm:py-4">
          {/* La clave por estado vuelve a pedir el logo tras un reintento, si antes había fallado. */}
          <LogoInstitucional
            key={estado.tipo}
            clave="logo-pie-pagina"
            alternativo={nombre}
            className="h-auto w-28 sm:w-40"
          />
          {estado.tipo === "listo" && (
            <span className="text-sm font-medium">{textoDe(estado.textos, `${superficie}.panel`)}</span>
          )}
        </div>
        <div className="franja-identidad" />
      </header>
      <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6">{children}</main>
    </div>
  );
}
