import { Button, Modal } from "@heroui/react";
import type { Texto } from "../../contenido/ContenidoContexto";
import { conValores, pesos } from "../../formato";

interface Props {
  readonly valor: number;
  readonly url: string;
  readonly texto: Texto;
  readonly abierto: boolean;
  readonly onCerrar: () => void;
}

/**
 * Avisa que el pago se hace fuera del portal. El enlace sigue siendo un `<a target="_blank">` y no un `window.open`:
 * la URL llega tras una llamada al servidor y el navegador bloquearía la ventana. Se cierra con un respiro para que
 * el navegador alcance a abrir la pestaña antes de que el enlace salga del DOM.
 */
export function AvisoSalidaPago({ valor, url, texto, abierto, onCerrar }: Props) {
  return (
    <Modal isOpen={abierto} onOpenChange={(estaAbierto) => !estaAbierto && onCerrar()}>
      <Modal.Backdrop>
        <Modal.Container size="sm">
          <Modal.Dialog className="rounded-[6px]">
            <Modal.Header>
              <Modal.Heading className="text-lg font-bold text-brand-navy">{texto("copago.aviso.titulo")}</Modal.Heading>
            </Modal.Header>
            <Modal.Body>
              <p className="text-base text-ink">{texto("copago.abierto.instrucciones")}</p>
            </Modal.Body>
            <Modal.Footer className="flex flex-col gap-2 sm:flex-row-reverse">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => window.setTimeout(onCerrar, 150)}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-[6px] bg-action px-5 text-base font-semibold text-white outline-offset-2 hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-focus-ring sm:w-auto"
              >
                {conValores(texto("copago.abierto.ir"), { valor: pesos(valor) })}
              </a>
              <Button slot="close" variant="outline" size="lg" className="w-full sm:w-auto">
                {texto("copago.aviso.volver")}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
