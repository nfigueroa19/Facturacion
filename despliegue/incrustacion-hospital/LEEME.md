# Publicar la prefactura de consulta externa en el sitio del hospital

Para Sistemas o el proveedor del sitio (1cero1). La prefactura se publica igual que los trámites en línea que ya existen, por ejemplo "Solicitud de paz y salvo": una página de SharePoint con el elemento "Visor de páginas" que muestra el trámite en un marco.

El portal ya viene preparado para el marco: dentro de él oculta su propio encabezado y pie, porque los pone la página del hospital.

## Pasos

### 1. Crear la página
Crear la página en la sección Ciudadanos, por ejemplo "Prefactura de consulta externa", con la misma plantilla de las páginas de trámites. Agregar la entrada de menú que corresponda.

### 2. Agregar el "Visor de páginas"
Igual que en "Solicitud de paz y salvo":
- Vínculo: `https://DIRECCION-DEL-PORTAL/prefactura`. La dirección definitiva se confirma cuando se defina dónde se aloja el portal.
- Alto: 1200 píxeles, como los demás trámites. Con el paso 3, ese alto se ajusta solo.
- Ancho: ajustar a la zona (100 %).

Si en lugar del "Visor de páginas" se usa un `<iframe>` escrito a mano:

```html
<iframe title="Prefactura de consulta externa" src="https://DIRECCION-DEL-PORTAL/prefactura" width="100%" height="1200" frameborder="0"></iframe>
```

No agregar el atributo `sandbox`. Si se agrega, debe incluir `allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox`: el pago del copago abre en otra pestaña.

### 3. Ajuste automático del alto (recomendado)
Sin este paso el trámite funciona con el alto fijo de 1200 píxeles y su propia barra de desplazamiento, como los trámites actuales. Con él, el marco crece y se encoge con el contenido y la página tiene una sola barra de desplazamiento.

1. Subir `ajuste-alto.js` (de esta carpeta) a la biblioteca de activos del sitio, por ejemplo `/SiteAssets/prefactura/ajuste-alto.js`. El tema del sitio ya usa esa biblioteca (`/SiteAssets/V1/`).
2. En la misma página, agregar un elemento "Editor de scripts" (o "Editor de contenido") con esta línea:

```html
<script src="/SiteAssets/prefactura/ajuste-alto.js" data-origen-portal="https://DIRECCION-DEL-PORTAL"></script>
```

`data-origen-portal` es la dirección del portal sin barra final. El script solo acepta mensajes de esa dirección y solo cambia el alto del marco que muestra el portal. No lee ni envía datos.

Si el "Editor de scripts" está deshabilitado en el sitio, se puede pegar el contenido de `ajuste-alto.js` dentro de `<script>...</script>` en la plantilla de la página, conservando el atributo `data-origen-portal` en esa etiqueta.

### 4. Permiso de nuestro lado
El servidor del portal tiene que autorizar al sitio del hospital a mostrarlo en un marco. Lo hace el equipo del portal, no el hospital, al publicarlo en su dirección definitiva. Mientras no se haga, el navegador muestra el marco en blanco.

## Cómo funciona el ajuste de alto
El portal, cuando detecta que está dentro de un marco, envía a la página que lo contiene un mensaje con su alto cada vez que cambia:

```js
{ tipo: "hslv-prefactura:alto", alto: 1234 }
```

`ajuste-alto.js` recibe el mensaje, verifica que venga de `data-origen-portal` y aplica ese alto al marco y al contenedor del elemento de SharePoint (el `div` con id `WebPartWPQ...`, que trae `style="height:1200px"`). El alto mínimo es 400 píxeles.

Código del lado del portal: `frontend/src/incrustacion.ts`.

## Probar sin tocar el sitio del hospital
`pagina-prueba.html` copia la estructura de una página de trámite del sitio (contenedor de SharePoint de 1200 píxeles y marco al 100 %) y carga el portal.

1. Arrancar el portal: `npm run dev` en `frontend/` (queda en `http://localhost:5173`).
2. Servir esta carpeta del repositorio por `http://localhost` (abrirla como archivo no ejecuta el script) y abrir `despliegue/incrustacion-hospital/pagina-prueba.html`.
3. Para otra dirección del portal: `?portal=https://...`. Para ver el comportamiento sin ajuste de alto: `?sin-ajuste`.
