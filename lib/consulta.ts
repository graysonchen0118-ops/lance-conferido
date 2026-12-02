import type { Estado } from "./motor";
import { inicioDoDia } from "./mock/semente";
import type { LanceRobo } from "./tipos";

export function lancesHoje(e: Estado) {
  const d0 = inicioDoDia(e.agora);
  const ls = e.lances.filter((l) => l.enviadoEm >= d0);
  const conta = (f: (l: LanceRobo) => boolean) => ls.filter(f).length;
  return {
    total: ls.length,
    aceitos: conta((l) => l.conf?.estado === "aceito"),
    pelaReleitura: conta((l) => l.conf?.estado === "aceito" && l.releitura),
    recusados: conta((l) => l.conf?.estado === "recusado"),
    semResposta: conta((l) => l.conf?.estado === "sem_resposta"),
    noCaminho: conta((l) => l.conf === null),
  };
}

export function coberturaChat(e: Estado) {
  const seguidos = e.pregoes.filter((p) => p.chat);
  const d0 = inicioDoDia(e.agora);
  const doDia = e.mensagens.filter((m) => m.em >= d0 && seguidos.some((p) => p.id === m.pregao));
  const lidas = doDia.filter((m) => m.lidaEm != null).length;
  const pendentes = (id: string) => e.mensagens.filter((m) => m.pregao === id && m.lidaEm == null).length;
  const emDia = seguidos.filter((p) => pendentes(p.id) === 0).length;
  return { seguidos: seguidos.length, emDia, mensagens: doDia.length, lidas, pendentes };
}

export function salasVivas(e: Estado) {
  return Object.values(e.salas)
    .filter((s) => s.fase !== "encerrada")
    .map((s) => ({ sala: s, pregao: e.pregoes.find((p) => p.id === s.pregaoId)! }))
    .filter((x) => x.pregao)
    .sort((a, b) => a.sala.fimEm - b.sala.fimEm);
}

export const NOMES_FASE = { aberta: "Lances abertos", prorrogacao: "Prorrogação automática", encerrada: "Encerrada" } as const;
export const NOMES_STATUS = { agendado: "Agendado", em_disputa: "Em disputa", em_analise: "Em análise", encerrado: "Encerrado" } as const;
export const NOMES_TIPO = { entrou: "Entrou na sala", leu: "Leitura", enviou: "Lance enviado", resposta: "Resposta do portal", releu: "Releitura", chat: "Chat" } as const;
