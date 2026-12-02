import type { ItemLido, LeituraSala } from "./tipos";

export const CAMPOS = [
  "melhorLance",
  "nossaPosicao",
  "tempoRestante",
  "fase",
] as const;
export type Campo = (typeof CAMPOS)[number];
type Fonte = "dados" | "tela";

export interface ItemConferido {
  numero: number;
  item: ItemLido;
  fonte: Record<Campo, Fonte>;
  diverge: Campo[];
}

const igual = (campo: Campo, a: ItemLido[Campo], b: ItemLido[Campo]) =>
  campo === "tempoRestante" ? Math.abs(Number(a) - Number(b)) <= 2 : a === b;

/** Junta o que o portal mandou à sala com o que a tela mostra, item por item. */
export function conferirLeitura(dados: LeituraSala, tela: LeituraSala) {
  return tela.itens.map((t): ItemConferido => {
    const d = dados.itens.find((x) => x.numero === t.numero);
    const item: ItemLido = { ...t, nossoLance: d?.nossoLance ?? t.nossoLance };
    const fonte: Record<Campo, Fonte> = {
      melhorLance: "tela",
      nossaPosicao: "tela",
      tempoRestante: "tela",
      fase: "tela",
    };
    const diverge: Campo[] = [];
    for (const campo of CAMPOS) {
      const valor = d ? d[campo] : null;
      if (valor === null) continue; // o portal não mandou: vale a tela
      fonte[campo] = "dados";
      if (t[campo] !== null && !igual(campo, valor, t[campo])) diverge.push(campo);
      Object.assign(item, { [campo]: valor });
    }
    return { numero: t.numero, item, fonte, diverge };
  });
}
