import { Button, FieldError, Form, Input, Label, Radio, RadioGroup, TextField } from "@heroui/react";
import { useState, type FormEvent } from "react";
import { TIPOS_DOCUMENTO_PAGADOR, type CampoPagador, type Pagador, type TipoDocumentoPagador } from "../../api/tipos";
import type { Texto } from "../../contenido/ContenidoContexto";
import { conValores, pesos } from "../../formato";

interface Props {
  readonly valor: number;
  readonly texto: Texto;
  readonly enviando: boolean;
  /** Campos que el backend rechazó; se marcan aunque la validación local los haya aceptado. */
  readonly rechazados: readonly CampoPagador[];
  readonly onEnviar: (pagador: Pagador) => void;
}

interface DefinicionCampo {
  readonly campo: CampoPagador;
  readonly nombre: keyof Omit<Pagador, "tipoDocumento">;
  readonly autoComplete: string;
  readonly modo?: "numeric" | "tel" | "email";
  readonly tipo?: "text" | "email" | "tel";
  readonly largo: number;
  readonly valido: (valor: string) => boolean;
}

// Mismos límites que el backend y la pasarela de 1cero1 (Pagador.kt).
const CAMPOS: readonly DefinicionCampo[] = [
  { campo: "IDENTIFICACION", nombre: "identificacion", autoComplete: "off", modo: "numeric", largo: 20, valido: (v) => /^\d{3,20}$/.test(v) },
  { campo: "NOMBRE", nombre: "nombre", autoComplete: "name", largo: 100, valido: (v) => v.length > 0 && v.length <= 100 },
  { campo: "EMAIL", nombre: "email", autoComplete: "email", modo: "email", tipo: "email", largo: 50, valido: (v) => v.length <= 50 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) },
  { campo: "TELEFONO", nombre: "telefono", autoComplete: "tel", modo: "tel", tipo: "tel", largo: 20, valido: (v) => /^\d{7,20}$/.test(v) },
];

/** Datos de quien paga. En PSE paga el titular de la cuenta del banco, que puede no ser el paciente. */
export function FormularioPagador({ valor, texto, enviando, rechazados, onEnviar }: Props) {
  const [tipoDocumento, setTipoDocumento] = useState<TipoDocumentoPagador>("CEDULA_CIUDADANIA");
  const errores = Object.fromEntries(
    CAMPOS.filter((c) => rechazados.includes(c.campo)).map((c) => [c.nombre, texto(`copago.pagador.campo.${c.nombre}.error`)]),
  );

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    const leer = (nombre: string) => String(datos.get(nombre) ?? "").trim();
    onEnviar({ tipoDocumento, identificacion: leer("identificacion"), nombre: leer("nombre"), email: leer("email"), telefono: leer("telefono") });
  };

  return (
    <Form onSubmit={enviar} validationErrors={errores} className="flex flex-col gap-5">
      <p className="text-base text-ink-muted">{texto("copago.pagador.descripcion")}</p>
      <RadioGroup value={tipoDocumento} onChange={(v) => setTipoDocumento(v as TipoDocumentoPagador)} className="flex flex-col gap-2">
        <Label className="text-base font-medium text-ink">{texto("copago.pagador.tipoDocumento")}</Label>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {TIPOS_DOCUMENTO_PAGADOR.map((opcion) => (
            <Radio key={opcion} value={opcion} className="min-h-11">
              <Radio.Content className="min-h-11 items-center text-base text-ink">
                <Radio.Control>
                  <Radio.Indicator />
                </Radio.Control>
                <Label>{texto(`copago.pagador.documento.${opcion}`)}</Label>
              </Radio.Content>
            </Radio>
          ))}
        </div>
      </RadioGroup>
      <div className="campos-tramite">
        {CAMPOS.map((c) => (
          <TextField
            key={c.nombre}
            name={c.nombre}
            type={c.tipo ?? "text"}
            inputMode={c.modo}
            isRequired
            autoComplete={c.autoComplete}
            validate={(v) => (c.valido(v.trim()) ? null : texto(`copago.pagador.campo.${c.nombre}.error`))}
            className="flex flex-col gap-2"
          >
            <Label className="text-base font-medium text-ink">{texto(`copago.pagador.campo.${c.nombre}`)}</Label>
            <Input maxLength={c.largo} className="min-h-11 text-base" />
            <FieldError className="text-sm font-medium text-danger-fg" />
          </TextField>
        ))}
      </div>
      <Button type="submit" size="lg" isPending={enviando} className="w-full sm:w-auto sm:self-start">
        {conValores(texto("copago.pagador.continuar"), { valor: pesos(valor) })}
      </Button>
    </Form>
  );
}
