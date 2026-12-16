import { Alert, Button, Skeleton } from "@heroui/react";
import { useEffect, useRef, type ReactNode } from "react";
import type { ClienteFacturador } from "../../api/clienteFacturador";
import { esSesionVencida } from "../../api/http";
import type { DetalleSolicitud as Detalle } from "../../api/tipos";
import { ErrorCarga } from "../../componentes/ErrorCarga";
import { EstadoSolicitud } from "../../componentes/EstadoSolicitud";
import type { Texto } from "../../contenido/ContenidoContexto";
import { conValores, fechaHora, fechaLarga } from "../../formato";
import { useCarga } from "../../useCarga";
import { textoCopago } from "../../componentes/textoCopago";
import { HistorialAtencion } from "./AccionesAtencion";
import { AccionesSolicitud } from "./AccionesSolicitud";
import { VisorSoportes } from "./VisorSoportes";
import { useAccionesDetalle, versionDetalle, type Aviso } from "./accionesDetalle";

interface Props {
  readonly cliente: ClienteFacturador;
  readonly token: string;
  readonly consecutivo: string;
  readonly texto: Texto;
  readonly onCerrar: () => void;
  /** La solicitud cambió de estado: la lista se vuelve a pedir. */
  readonly onCambio: () => void;
  readonly onSesionVencida: () => void;
}

export function DetalleSolicitud({ cliente, token, consecutivo, texto, onCerrar, onCambio, onSesionVencida }: Props) {
  const { carga, recargar } = useCarga((senal) => cliente.detalle(token, consecutivo, senal), [consecutivo]);
  const titulo = useRef<HTMLHeadingElement>(null);
  const vencida = carga.tipo === "error" && esSesionVencida(carga.error);
  // El botón usado desaparece con el cambio de estado, así que el foco vuelve al título del detalle.
  const alTerminar = () => {
    titulo.current?.focus();
    recargar();
    onCambio();
  };
  const { aviso, acciones } = useAccionesDetalle({ cliente, token, consecutivo, alTerminar, onSesionVencida });

  useEffect(() => titulo.current?.focus(), []);
  useEffect(() => {
    if (vencida) onSesionVencida();
  }, [vencida, onSesionVencida]);

  return (
    <aside aria-labelledby="titulo-detalle" className="flex min-w-0 flex-col gap-5 rounded-[6px] border border-border p-4 xl:sticky xl:top-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-2">
          <h2 id="titulo-detalle" ref={titulo} tabIndex={-1} className="text-lg font-bold text-brand-navy outline-none">
            {conValores(texto("detalle.titulo"), { consecutivo })}
          </h2>
          {carga.tipo === "lista" && <EstadoSolicitud estado={carga.valor.resumen.estado} texto={texto} />}
        </div>
        <Button variant="outline" size="sm" onPress={onCerrar}>
          {texto("detalle.cerrar")}
        </Button>
      </div>
      {aviso !== null && <AvisoAccion aviso={aviso} texto={texto} />}
      {carga.tipo === "lista" ? (
        <ContenidoDetalle
          detalle={carga.valor}
          texto={texto}
          visor={
            <VisorSoportes
              consecutivo={consecutivo}
              cargados={carga.valor.resumen.soportes}
              texto={texto}
              pedir={(tipo, senal) => cliente.soporte(token, consecutivo, tipo, senal)}
            />
          }
          acciones={<AccionesSolicitud key={versionDetalle(carga.valor)} detalle={carga.valor} texto={texto} {...acciones} />}
        />
      ) : carga.tipo === "error" && !vencida ? (
        <ErrorCarga texto={texto} titulo="detalle.error" onReintentar={recargar} />
      ) : (
        <CargandoDetalle texto={texto} />
      )}
    </aside>
  );
}

function AvisoAccion({ aviso, texto }: { aviso: Aviso; texto: Texto }) {
  return (
    <Alert status={aviso.exito ? "success" : "danger"} role={aviso.exito ? "status" : "alert"} className="aparicion-estado">
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Description>{texto(aviso.clave)}</Alert.Description>
      </Alert.Content>
    </Alert>
  );
}

function CargandoDetalle({ texto }: { texto: Texto }) {
  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">{texto("detalle.cargando")}</span>
      <Skeleton className="h-24 w-full rounded-[6px]" />
      <Skeleton className="h-48 w-full rounded-[6px]" />
    </div>
  );
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-4">
      <h3 className="text-sm font-bold uppercase tracking-wide text-ink-muted">{titulo}</h3>
      {children}
    </section>
  );
}

function Datos({ filas }: { filas: readonly (readonly [string, string])[] }) {
  return (
    <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-x-4 gap-y-1.5 text-sm">
      {filas.map(([etiqueta, valor]) => (
        <div key={etiqueta} className="contents">
          <dt className="text-ink-muted">{etiqueta}</dt>
          <dd className="break-words font-medium text-ink">{valor}</dd>
        </div>
      ))}
    </dl>
  );
}

interface PropsContenido {
  readonly detalle: Detalle;
  readonly texto: Texto;
  readonly visor: ReactNode;
  readonly acciones: ReactNode;
}

function ContenidoDetalle({ detalle, texto, visor, acciones }: PropsContenido) {
  return (
    <>
      <Seccion titulo={texto("detalle.cita")}>
        <Datos filas={filasCita(detalle, texto)} />
      </Seccion>
      <Seccion titulo={texto("detalle.datos")}>
        <Datos filas={detalle.datos.map((dato) => [dato.etiqueta, dato.valor] as const)} />
      </Seccion>
      <Seccion titulo={texto("detalle.soportes")}>{visor}</Seccion>
      <Seccion titulo={texto("detalle.novedades")}>
        <ListaNovedades novedades={detalle.novedades} texto={texto} />
      </Seccion>
      {detalle.validacion !== null && (
        <p className="text-sm text-ink-muted">
          {conValores(texto("detalle.validacion"), { facturador: detalle.validacion.facturador, fecha: fechaHora(detalle.validacion.fecha) })}
        </p>
      )}
      <Seccion titulo={texto("detalle.atencion")}>
        <HistorialAtencion atencion={detalle.atencion} texto={texto} />
      </Seccion>
      <Seccion titulo={texto("detalle.acciones")}>{acciones}</Seccion>
    </>
  );
}

function filasCita({ resumen }: Detalle, texto: Texto): readonly (readonly [string, string])[] {
  return [
    [texto("columna.identificacion"), resumen.identificacion],
    [texto("cita.fecha"), fechaLarga(resumen.cita.fecha)],
    [texto("cita.medico"), resumen.cita.medico],
    [texto("cita.especialidad"), resumen.cita.especialidad],
    [texto("cita.regimen"), texto(`regimen.${resumen.cita.regimen}`)],
    [texto("cita.copago"), textoCopago(resumen.cita, resumen.pago, texto)],
    [texto("columna.enviada"), fechaHora(resumen.fechaEnvio)],
  ];
}

function ListaNovedades({ novedades, texto }: { novedades: Detalle["novedades"]; texto: Texto }) {
  if (novedades.length === 0) return <p className="text-sm text-ink-muted">{texto("detalle.sin-novedades")}</p>;
  return (
    <ul className="flex flex-col gap-2 text-sm">
      {novedades.map((novedad) => (
        <li key={novedad.fecha} className="rounded-[6px] bg-state-pendiente-bg p-2 text-ink">
          {novedad.descripcion}
          <span className="mt-0.5 block text-state-pendiente-fg">
            {novedad.facturador}, {fechaHora(novedad.fecha)}
          </span>
        </li>
      ))}
    </ul>
  );
}
