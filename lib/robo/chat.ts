import type { Cursor, Mensagem } from "./tipos";

/** Cada pregão tem o próprio marcador. O chat mostra a hora só até o segundo,
 *  então o marcador guarda também quem já foi lido naquele mesmo segundo. */
export function lerChat(
  pregao: string,
  todas: Mensagem[],
  cursor?: Cursor,
): { novas: Mensagem[]; cursor: Cursor } {
  const ate = cursor?.ate ?? 0;
  const lidas = new Set(cursor?.noLimite ?? []);
  const novas = todas
    .filter((m) => m.pregao === pregao)
    .filter((m) => m.em > ate || (m.em === ate && !lidas.has(m.id)))
    .sort((a, b) => a.em - b.em);
  if (!novas.length)
    return { novas, cursor: cursor ?? { pregao, ate, noLimite: [] } };
  const fim = novas[novas.length - 1].em;
  const doSegundo = novas.filter((m) => m.em === fim).map((m) => m.id);
  const noLimite = fim === ate ? [...lidas, ...doSegundo] : doSegundo;
  return { novas, cursor: { pregao, ate: fim, noLimite } };
}

/** Segundo cheio, como o portal mostra: 14:03:27. */
export const segundo = (ms: number) => Math.floor(ms / 1000) * 1000;
