import type { ItemLido } from "./tipos";

/** Lugar da regra de lance que já existe no sistema. Aqui: cobrir o primeiro lugar
 *  pelo decremento mínimo, nunca abaixo do piso do item. */
export function decidirLance(item: ItemLido, piso: number, decremento: number): number | null {
  if (item.fase === "encerrada" || item.melhorLance === null || item.nossaPosicao === 1) return null;
  const valor = Math.round((item.melhorLance - decremento) * 100) / 100;
  return valor >= piso ? valor : null;
}
