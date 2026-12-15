import { ChevronDown, Search } from "lucide-react";
import { IMAGENES, MENU, RUTA_PORTADA, type EntradaMenu } from "./datosSitio";

export function EncabezadoSitio() {
  return (
    <header className="flex flex-col bg-white">
      <div className="bg-[#3366cc] py-2">
        <a href="https://www.gov.co/" className="mx-auto flex justify-center lg:container lg:justify-start lg:px-[86px]">
          <img src={`${IMAGENES}/logoGov.svg`} alt="Portal del Estado colombiano GOV.CO" className="w-32 object-contain" />
        </a>
      </div>
      <div className="grid w-full items-center py-5 lg:container lg:mx-auto lg:grid-cols-2 lg:px-[86px]">
        <a href={RUTA_PORTADA} className="flex justify-center px-6 lg:justify-start">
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
      <nav aria-label="Menú del sitio del hospital" className="hidden bg-[#f2f2f2] lg:block">
        <ul className="mx-auto flex items-stretch justify-between px-6 lg:container">
          {MENU.map((entrada) => (
            <ElementoMenu key={entrada.texto} entrada={entrada} />
          ))}
        </ul>
      </nav>
    </header>
  );
}

const ESTILO_ENLACE = "flex h-full items-center gap-3 px-4 py-2 text-sm font-semibold text-[#444]";

function ElementoMenu({ entrada }: { entrada: EntradaMenu }) {
  if (entrada.submenu === undefined) {
    return (
      <li>
        <a href={entrada.href} className={`${ESTILO_ENLACE} max-w-60 leading-tight hover:bg-[#128b37] hover:text-white`}>
          {entrada.texto}
        </a>
      </li>
    );
  }
  return (
    <li className="group relative">
      <button type="button" aria-haspopup="true" className={`${ESTILO_ENLACE} group-hover:bg-[#128b37] group-hover:text-white group-focus-within:bg-[#128b37] group-focus-within:text-white`}>
        {entrada.texto}
        <ChevronDown size={16} aria-hidden="true" className="transition-transform duration-500 group-hover:rotate-180" />
      </button>
      <ul className="invisible absolute left-0 z-10 w-72 bg-white py-2 shadow-lg group-focus-within:visible group-hover:visible">
        {entrada.submenu.map((enlace) => (
          <li key={enlace.texto}>
            <a href={enlace.href} className="block px-4 py-2 text-sm text-[#444] hover:bg-[#f2f2f2] hover:text-[#128b37]">
              {enlace.texto}
            </a>
          </li>
        ))}
      </ul>
    </li>
  );
}
