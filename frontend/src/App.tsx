import { useCallback, useEffect, useState } from "react";
import type { ClienteFacturador } from "./api/clienteFacturador";
import type { ClientePaciente } from "./api/clientePaciente";
import type { ClientePersonal } from "./api/clientePersonal";
import type { ClientePruebas } from "./api/clientePruebas";
import type { CatalogoPruebas } from "./api/tipos";
import { lectorDe, useContenido } from "./contenido/ContenidoContexto";
import { EsqueletoAcceso } from "./componentes/EsqueletoAcceso";
import { ErrorContenido } from "./componentes/ErrorContenido";
import { Marco, type Superficie } from "./componentes/Marco";
import { AppPaciente } from "./pantallas/paciente/AppPaciente";
import { AppPersonal } from "./pantallas/personal/AppPersonal";
import { Portada } from "./pantallas/portada/Portada";
import { useCarga } from "./useCarga";

export interface Clientes {
  readonly paciente: ClientePaciente;
  readonly facturador: ClienteFacturador;
  readonly personal: ClientePersonal;
  readonly pruebas: ClientePruebas;
}

const RUTAS = {
  "/prefactura": "paciente",
  "/facturador": "facturador",
  "/callcenter": "callcenter",
  "/digiturno": "digiturno",
} as const;

/** Cada módulo tiene su ruta. La raíz y cualquier otra ruta no es un módulo: muestra la portada. */
export const superficieDe = (ruta: string): Superficie | null =>
  Object.entries(RUTAS).find(([prefijo]) => ruta === prefijo || ruta.startsWith(`${prefijo}/`))?.[1] ?? null;

interface PropsPantalla {
  readonly clientes: Clientes;
  readonly superficie: Superficie;
  readonly navegar: (ruta: string) => void;
}

/** El catálogo de pruebas es opcional: si el backend no lo publica o no responde, las pantallas siguen sin él. */
function useCatalogoPruebas(cliente: ClientePruebas): CatalogoPruebas | null {
  const { carga } = useCarga((senal) => cliente.catalogo(senal), []);
  return carga.tipo === "lista" ? carga.valor : null;
}

function PantallaSegunContenido({ clientes, superficie, navegar }: PropsPantalla) {
  const { estado, reintentar } = useContenido();
  const catalogo = useCatalogoPruebas(clientes.pruebas);
  switch (estado.tipo) {
    case "cargando":
      return <EsqueletoAcceso />;
    case "error":
      return <ErrorContenido onReintentar={reintentar} />;
    case "listo": {
      const texto = lectorDe(estado.textos);
      return superficie === "paciente" ? (
        <AppPaciente cliente={clientes.paciente} texto={texto} catalogo={catalogo} />
      ) : (
        <AppPersonal clientes={clientes} superficie={superficie} texto={texto} navegar={navegar} catalogo={catalogo} />
      );
    }
  }
}

/**
 * Entre los módulos se navega sin recargar la página: la sesión vive solo en memoria y una recarga
 * obligaría a ingresar de nuevo.
 */
export function App({ clientes, ruta }: { clientes: Clientes; ruta: string }) {
  const [rutaActual, setRutaActual] = useState(ruta);
  const navegar = useCallback((destino: string) => {
    window.history.pushState(null, "", destino);
    setRutaActual(destino);
  }, []);

  useEffect(() => {
    const alVolver = () => setRutaActual(window.location.pathname);
    window.addEventListener("popstate", alVolver);
    return () => window.removeEventListener("popstate", alVolver);
  }, []);

  const superficie = superficieDe(rutaActual);
  if (superficie === null) return <Portada />;
  return (
    <Marco superficie={superficie} ruta={rutaActual} navegar={navegar}>
      <PantallaSegunContenido clientes={clientes} superficie={superficie} navegar={navegar} />
    </Marco>
  );
}
