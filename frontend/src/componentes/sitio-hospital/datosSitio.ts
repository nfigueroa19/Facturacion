/**
 * Copia del encabezado y el pie de www.hosusana.gov.co (revisados el 2026-12-15) para que el sitio de pruebas se vea
 * como quedará la prefactura dentro de la página del hospital. En la versión final esto lo pone la página anfitriona
 * y el portal no lo muestra (ver Marco.tsx). Las imágenes se cargan del propio sitio del hospital.
 */
export const SITIO = "https://www.hosusana.gov.co";
export const IMAGENES = `${SITIO}/SiteAssets/V1/assets/img`;

export interface Enlace {
  readonly texto: string;
  readonly href: string;
}

const enSitio = (texto: string, ruta: string): Enlace => ({ texto, href: `${SITIO}${ruta}` });

/** La portada del portal es la copia de la página principal del hospital (public/portada/). */
export const RUTA_INICIO = "/";

/** Menú del portal: la portada y un módulo por cada actor. Misma barra del sitio del hospital, con estas secciones. */
export const MENU: readonly Enlace[] = [
  { texto: "Inicio", href: RUTA_INICIO },
  { texto: "Prefactura", href: "/prefactura" },
  { texto: "Call center", href: "/callcenter" },
  { texto: "Facturador", href: "/facturador" },
  { texto: "Digiturno", href: "/digiturno" },
];

export const MIGA: readonly Enlace[] = [
  enSitio("Hospital Susana Lopez de Valencia", "/Paginas/inicio.aspx"),
  enSitio("Ciudadanos", "/Ciudadanos/Paginas/Inicio.aspx"),
];

export const SEDES = [
  { nombre: "Sede la Ladera", direccion: "Calle15 No 17a - 196 La Ladera" },
  { nombre: "Sede San Camilo", direccion: "Cra. 8 #9-66, Cauca, Colombia" },
] as const;

export const HORARIO = "Horarios de Atencion: De lunes a viernes de 7:00 am a 5:00 pm";
export const CODIGO_POSTAL = "Código Postal: 190004";

export const ENLACES_PIE: readonly Enlace[] = [
  enSitio("Mapa del sitio", "/Transparencia/Paginas/Mapa-del-Sitio.aspx"),
  enSitio("Política de privacidad", "/Transparencia/PoliticasLineamientos/Política%20de%20Privacidad%20y%20Condiciones%20de%20Uso%20de%20Sitio%20Web.pdf"),
  enSitio("Política tratamiento de datos", "/Transparencia/PoliticasLineamientos/Política%20tratamiento%20de%20datos.pdf"),
  enSitio("Término y condiciones", "/Transparencia/Paginas/Termino-y-condiciones.aspx"),
];

export const CORREO_NOTIFICACIONES = "notificacionesjudiciales@hosusana.gov.co";

export const REDES: readonly Enlace[] = [
  { texto: "Facebook", href: "https://www.facebook.com/HSLV01" },
  { texto: "Instagram", href: "https://www.instagram.com/hospitalsusanalopez/" },
  { texto: "YouTube", href: "https://www.youtube.com/@hospitalsusanal%C3%B3pezdevalencia" },
  { texto: "TikTok", href: "https://www.tiktok.com/@hospitalsusanalopez" },
];

export const CERTIFICADOS = ["7certificado01.png", "LOGO1.png", "IQ%20AJUSTADO.png", "certificado04.png"] as const;
