/*
 * Ajuste automático del alto del marco de la prefactura de consulta externa.
 *
 * Va en la página del sitio del hospital que contiene el marco (elemento "Visor de páginas" de SharePoint o un
 * <iframe> propio). El portal envía su alto cada vez que cambia; este script se lo aplica al marco y al
 * contenedor del elemento de SharePoint, que trae un alto fijo (style="height:1200px").
 *
 * Uso:
 *   <script src="/SiteAssets/prefactura/ajuste-alto.js" data-origen-portal="https://DIRECCION-DEL-PORTAL"></script>
 *
 * data-origen-portal es la dirección del portal sin ruta ni barra final. Solo se aceptan mensajes de ese origen.
 * Sin este script el trámite funciona igual, con el alto fijo que tenga el marco y barra de desplazamiento propia.
 */
(function () {
  var script = document.currentScript;
  var origenPortal = script && script.getAttribute("data-origen-portal");
  var ALTO_MINIMO = 400;
  if (!origenPortal) return;

  window.addEventListener("message", function (evento) {
    if (evento.origin !== origenPortal) return;
    var datos = evento.data;
    if (!datos || datos.tipo !== "hslv-prefactura:alto" || typeof datos.alto !== "number") return;

    var marcos = document.getElementsByTagName("iframe");
    for (var i = 0; i < marcos.length; i++) {
      if (marcos[i].contentWindow !== evento.source) continue;
      var alto = Math.max(ALTO_MINIMO, Math.ceil(datos.alto)) + "px";
      marcos[i].style.height = alto;
      var contenedor = marcos[i].parentElement;
      // El contenedor de SharePoint (div con id WebPartWPQ...) fija el alto en su atributo style.
      if (contenedor && contenedor.style.height) contenedor.style.height = alto;
    }
  });
})();
