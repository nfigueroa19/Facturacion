import { Button } from "@heroui/react";
import type { Texto } from "../../contenido/ContenidoContexto";

interface Props {
  readonly texto: Texto;
  readonly claveContinuar: string;
  readonly destacarContinuar: boolean;
  readonly enviando: boolean;
  readonly verificandoPago: boolean;
  readonly onVolver: () => void;
  readonly onContinuar: () => void;
}

export function BotonesPaso({ texto, claveContinuar, destacarContinuar, enviando, verificandoPago, onVolver, onContinuar }: Props) {
  return (
    <div className="flex flex-col-reverse gap-3 sm:flex-row">
      <Button variant="outline" size="lg" onPress={onVolver} isDisabled={enviando || verificandoPago} className="w-full sm:w-auto">
        {texto("pasos.volver")}
      </Button>
      <Button variant={destacarContinuar ? "primary" : "outline"} size="lg" isPending={enviando} isDisabled={verificandoPago} onPress={onContinuar} className="w-full sm:w-auto">
        {texto(claveContinuar)}
      </Button>
    </div>
  );
}
