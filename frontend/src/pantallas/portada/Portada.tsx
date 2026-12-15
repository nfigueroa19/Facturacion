/**
 * Página principal del portal: copia de la portada del hospital (public/portada/copia.html, generada con
 * scripts/copiar-portada.mjs) con el menú hacia los módulos. Va en un iframe sin allow-same-origin: la copia ejecuta
 * scripts del hospital y no debe alcanzar el almacenamiento ni la sesión del portal.
 */
export function Portada() {
  return (
    <iframe
      title="Portada del Hospital Susana López de Valencia"
      src="/portada/copia"
      sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
      className="block h-dvh w-full border-0"
    />
  );
}
