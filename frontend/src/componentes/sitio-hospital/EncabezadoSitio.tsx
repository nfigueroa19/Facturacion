import { Search } from "lucide-react";
import type { MouseEvent } from "react";
import { IMAGENES, MENU, RUTA_INICIO } from "./datosSitio";

interface Props {
  /** Ruta actual, para marcar la sección activa del menú. */
  readonly ruta: string;
  /** Navegación sin recarga: la sesión del personal vive solo en memoria y una recarga la perdería. */
  readonly navegar: (ruta: string) => void;
}

const esSeccionActual = (ruta: string, href: string) => (href === RUTA_INICIO ? ruta === href : ruta.startsWith(href));

export function EncabezadoSitio({ ruta, navegar }: Props) {
  const ir = (destino: string) => (evento: MouseEvent) => {
    evento.preventDefault();
    navegar(destino);
  };
  return (
    <header className="flex flex-col bg-white">
      <div className="bg-[#3366cc] py-2">
        <a href="https://www.gov.co/" className="mx-auto flex justify-center lg:container lg:justify-start lg:px-[86px]">
          <img src={`${IMAGENES}/logoGov.svg`} alt="Portal del Estado colombiano GOV.CO" className="w-32 object-contain" />
        </a>
      </div>
      <div className="grid w-full items-center py-5 lg:container lg:mx-auto lg:grid-cols-2 lg:px-[86px]">
        <a href={RUTA_INICIO} onClick={ir(RUTA_INICIO)} className="flex justify-center px-6 lg:justify-start">
          <img src={`${IMAGENES}/logo-hospital.png`} alt="Hospital Susana López de Valencia E.S.E." className="w-[300px] object-contain" />
        </a>
        {/* En el sitio el buscador también es de solo lectura: lo abre un script del sitio, que aquí no existe. */}
        <div aria-hidden="true" className="hidden justify-end lg:flex">
          <span className="flex rounded-full bg-slate-200">
            <span className="flex w-60 items-center px-5 text-[18px] text-[#444]/70">Buscar...</span>
            <span className="flex size-[50px] items-center justify-center rounded-full bg-[#128b37] text-white">
              <Search size={18} strokeWidth={3} />
            </span>
          </span>
        </div>
      </div>
      <nav aria-label="Menú del portal" className="bg-[#f2f2f2]">
        <ul className="mx-auto flex flex-wrap items-stretch px-6 lg:container">
          {MENU.map((enlace) => (
            <li key={enlace.href}>
              <a
                href={enlace.href}
                onClick={ir(enlace.href)}
                aria-current={esSeccionActual(ruta, enlace.href) ? "page" : undefined}
                className="flex h-full items-center px-4 py-2 text-sm font-semibold text-[#444] hover:bg-[#128b37] hover:text-white aria-[current=page]:bg-[#128b37] aria-[current=page]:text-white"
              >
                {enlace.texto}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}
