/**
 * El portal se publica dentro de una página del sitio del hospital, en un marco (iframe), como los demás trámites
 * en línea. Ahí la página del hospital ya pone el encabezado, el menú y el pie, y el marco debe crecer con el
 * contenido para que no haya doble barra de desplazamiento.
 */

/** Tipo del mensaje que lee `despliegue/incrustacion-hospital/ajuste-alto.js` en la página del hospital. */
export const MENSAJE_ALTO = "hslv-prefactura:alto";

export function estaIncrustado(): boolean {
  try {
    return window.self !== window.top;
  } catch {
    // Un anfitrión de otro origen puede bloquear el acceso a window.top: en ese caso sí hay marco.
    return true;
  }
}

/**
 * Envía el alto del documento a la página que contiene el marco cada vez que cambia.
 * El destino es "*" porque el mensaje solo lleva un número; la página del hospital filtra por el origen del portal.
 */
export function avisarAltoAlAnfitrion(): void {
  const raiz = document.documentElement;
  let ultimo = 0;
  const avisar = () => {
    const alto = Math.ceil(raiz.getBoundingClientRect().height);
    if (alto === ultimo) return;
    ultimo = alto;
    window.parent.postMessage({ tipo: MENSAJE_ALTO, alto }, "*");
  };
  new ResizeObserver(avisar).observe(raiz);
  avisar();
}
