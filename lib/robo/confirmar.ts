import type { Confirmacao, LanceEnviado, LeituraSala, RespostaPortal } from "./tipos";

/** O lance só conta quando o portal registrou. Silêncio nunca vira recusa. */
export function confirmarLance(
  lance: LanceEnviado,
  resposta: RespostaPortal | null,
  sala: LeituraSala,
): Confirmacao {
  const naSala = sala.itens.some(
    (i) => i.numero === lance.item && i.nossoLance === lance.valor,
  );
  if (resposta?.ok && naSala)
    return { estado: "aceito", prova: "resposta e sala" };
  if (resposta && !resposta.ok)
    return { estado: "recusado", motivo: resposta.mensagem };
  if (naSala) return { estado: "aceito", prova: "releitura da sala" };
  return { estado: "sem_resposta", proximo: "reler a sala antes de lance novo" };
}

/** Depois de um sem resposta, nenhum valor novo sai antes de reler a sala. */
export function podeDarLance(ultima: Confirmacao | undefined, releuDepois: boolean) {
  return ultima?.estado !== "sem_resposta" || releuDepois;
}
