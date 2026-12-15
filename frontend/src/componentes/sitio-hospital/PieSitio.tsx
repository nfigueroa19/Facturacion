import { PhoneCall } from "lucide-react";
import { CERTIFICADOS, CODIGO_POSTAL, CORREO_NOTIFICACIONES, ENLACES_PIE, HORARIO, IMAGENES, REDES, SEDES } from "./datosSitio";

/** El sitio pone además un mapa de Google por sede; aquí no va, para no cargar contenido de terceros en el portal. */
export function PieSitio() {
  return (
    <footer className="relative bg-[url(https://www.hosusana.gov.co/SiteAssets/V1/assets/img/Test-Footer.jpg)] bg-cover bg-center text-white">
      <div className="absolute inset-0 bg-[rgba(0,70,0,0.85)]" aria-hidden="true" />
      <div className="relative mx-auto flex w-full flex-col px-6 lg:container">
        <div className="flex justify-center py-10">
          <img src={`${IMAGENES}/logo-hospital-footer.png`} alt="Hospital Susana López de Valencia E.S.E." className="w-[300px]" />
        </div>
        <div className="grid items-start gap-10 pb-10 md:grid-cols-2">
          <div className="flex flex-col gap-6 md:items-center">
            {SEDES.map((sede) => (
              <section key={sede.nombre} className="flex max-w-[400px] flex-col">
                <h2 className="text-2xl font-bold">{sede.nombre}</h2>
                <span>{sede.direccion}</span>
                <span>{HORARIO}</span>
                <span>{CODIGO_POSTAL}</span>
              </section>
            ))}
          </div>
          <div className="flex flex-col items-center gap-6 md:items-start">
            <ul className="flex flex-col gap-2 text-center text-sm md:text-start">
              {ENLACES_PIE.map((enlace) => (
                <li key={enlace.texto}>
                  <a href={enlace.href} className="hover:underline">
                    {enlace.texto}
                  </a>
                </li>
              ))}
            </ul>
            <p className="flex flex-col text-center font-semibold md:text-start">
              Notificaciones Judiciales:
              <a href={`mailto:${CORREO_NOTIFICACIONES}`} className="font-normal hover:underline">
                {CORREO_NOTIFICACIONES}
              </a>
            </p>
            <section className="flex flex-col items-center gap-1 md:items-start">
              <h2 className="font-semibold">Síguenos</h2>
              <ul className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-sm">
                {REDES.map((red) => (
                  <li key={red.texto}>
                    <a href={red.href} className="underline-offset-2 hover:underline">
                      {red.texto}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
            <a href="tel:600838636" className="flex items-center gap-3 hover:underline">
              <PhoneCall size={18} aria-hidden="true" />
              (600) 838 636
            </a>
            <div className="flex items-end gap-6">
              {CERTIFICADOS.map((archivo) => (
                <img key={archivo} src={`${IMAGENES}/certificados/${archivo}`} alt="Certificación del hospital" className="h-[60px] w-auto" />
              ))}
              <img src={`${IMAGENES}/super-salud.png`} alt="Vigilado Supersalud" className="w-[150px]" />
            </div>
          </div>
        </div>
      </div>
      <div className="relative bg-[rgba(0,60,0,0.6)] py-3 text-center text-sm">© {new Date().getFullYear()} Entidad. Todos los derechos reservados</div>
    </footer>
  );
}
