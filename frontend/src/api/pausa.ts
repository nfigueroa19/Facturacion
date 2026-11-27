/** Espera entre consultas. Las pruebas la reemplazan para no depender del reloj. */
export type Pausa = (ms: number) => Promise<void>;

export const pausaReal: Pausa = (ms) => new Promise((resolver) => setTimeout(resolver, ms));
