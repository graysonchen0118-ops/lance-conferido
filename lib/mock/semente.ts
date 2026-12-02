import type { Acao, DiaChat, Item, LanceRobo, Pregao, StatusPregao } from "../tipos";
import type { Mensagem } from "../robo/tipos";
import { segundo } from "../robo/chat";
import { centavos, rng } from "../util";
import { FALAS, GRUPOS, ORGAOS, PRODUTOS } from "./catalogo";

const MIN = 60_000;
const HORA = 60 * MIN;
const DIA = 24 * HORA;

export interface MensagemLida extends Mensagem {
  lidaEm: number | null;
}

export interface Semente {
  pregoes: Pregao[];
  acoes: Acao[];
  lances: LanceRobo[];
  mensagens: MensagemLida[];
  dias: DiaChat[];
}

/** Meia-noite de hoje em Brasília, em ms. */
export function inicioDoDia(agora: number) {
  const brt = agora - 3 * HORA;
  return brt - (brt % DIA) + 3 * HORA;
}

/** Hora de expediente: entre 8h e 17h de Brasília. */
const expediente = (dia0: number, r: () => number) => dia0 + 8 * HORA + Math.floor(r() * 9 * 4) * 15 * MIN;

export function semear(agora: number, seed = 2026): Semente {
  const r = rng(seed);
  const pega = <T,>(xs: T[]) => xs[Math.floor(r() * xs.length)];
  const entre = (a: number, b: number) => a + (b - a) * r();
  const hoje = inicioDoDia(agora);
  const pregoes: Pregao[] = [];

  // 3 salas em disputa agora, 9 em análise (fase de lances já encerrada), 8 agendados, 16 encerrados
  const plano: { status: StatusPregao; sessao: number }[] = [
    ...[6, 9, 13].map((m) => ({ status: "em_disputa" as const, sessao: agora - m * MIN })),
    ...Array.from({ length: 9 }, (_, i) => ({ status: "em_analise" as const, sessao: i < 3 ? Math.min(hoje + 8 * HORA + i * 45 * MIN, agora - (3 - i) * HORA) : hoje - (1 + (i % 3)) * DIA + 9 * HORA + i * 20 * MIN })),
    ...Array.from({ length: 8 }, (_, i) => ({ status: "agendado" as const, sessao: i < 2 ? agora + (70 + i * 95) * MIN : expediente(hoje + (1 + Math.floor(i / 2)) * DIA, r) })),
    ...Array.from({ length: 16 }, (_, i) => ({ status: "encerrado" as const, sessao: expediente(hoje - (3 + i) * DIA, r) })),
  ];

  let numero = 31;
  plano.forEach((p, k) => {
    const grupo = k === 0 ? GRUPOS[0] : k === 1 ? GRUPOS[1] : k === 2 ? GRUPOS[5] : pega(GRUPOS);
    const qtos = Math.min(grupo.length, grupo.length > 3 ? 3 + Math.floor(r() * 2) : grupo.length);
    const itens: Item[] = grupo.slice(0, qtos).map((chave, i) => {
      const pr = PRODUTOS.find((x) => x.chave === chave)!;
      const estimado = centavos(pr.estimado * entre(0.94, 1.08));
      return {
        n: i + 1,
        descricao: pr.descricao,
        unidade: pr.unidade,
        qtd: Math.round(entre(pr.qtd[0], pr.qtd[1]) / 10) * 10,
        estimado,
        piso: centavos(estimado * entre(0.79, 0.86)),
        decremento: pr.decremento,
        foto: pr.chave,
      };
    });
    const pr0 = PRODUTOS.find((x) => x.chave === grupo[0])!;
    numero += 1 + Math.floor(r() * 9);
    pregoes.push({
      id: `pe-${String(numero).padStart(3, "0")}`,
      numero: `${String(numero).padStart(3, "0")}/2026`,
      portal: k % 2 === 0 ? "A" : "B",
      orgao: k < 3 ? ORGAOS[[0, 2, 10][k]] : pega(ORGAOS),
      uasg: String(Math.floor(entre(910000, 989999))),
      objeto: `${p.status === "encerrado" && r() < 0.4 ? "Registro de preços para aquisição" : "Aquisição"} de ${pr0.objeto}`,
      sessao: p.sessao,
      status: p.status,
      robo: p.status !== "encerrado",
      chat: p.status === "em_disputa" || p.status === "em_analise",
      itens,
    });
  });

  // histórico: o que o robô fez nas sessões que já passaram
  const acoes: Acao[] = [];
  const lances: LanceRobo[] = [];
  let seq = 1;
  const acao = (a: Omit<Acao, "id">) => acoes.push({ ...a, id: `h${seq++}` });
  pregoes
    .filter((p) => (p.status === "em_analise" || p.status === "encerrado") && p.sessao > hoje - 7 * DIA)
    .forEach((p) => {
      let t = p.sessao + Math.floor(entre(20, 90)) * 1000;
      acao({ em: t, pregaoId: p.id, tipo: "entrou", texto: `Pregão ${p.numero} achado na tela de propostas. Sala de disputa aberta.`, tom: "info" });
      p.itens.forEach((it) => {
        let melhor = centavos(it.estimado * entre(0.9, 0.97));
        const rodadas = 2 + Math.floor(r() * 4);
        for (let k = 0; k < rodadas; k++) {
          t += Math.floor(entre(25, 140)) * 1000;
          const valor = centavos(melhor - it.decremento * (1 + Math.floor(r() * 2)));
          if (valor < it.piso) break;
          const sorte = r();
          const modo = sorte < 0.84 ? "normal" : sorte < 0.94 ? "lenta" : "recusa";
          const ms = modo === "normal" ? Math.floor(entre(240, 980)) : null;
          const id = `hl${seq++}`;
          acao({ em: t, pregaoId: p.id, tipo: "enviou", item: it.n, texto: `Lance de ${valor.toFixed(2).replace(".", ",")} enviado no item ${it.n}.`, tom: "info" });
          if (modo === "normal") {
            acao({ em: t + (ms ?? 0), pregaoId: p.id, tipo: "resposta", item: it.n, texto: `Portal respondeu em ${ms} ms e a sala mostra o lance como nosso. Aceito.`, tom: "ok" });
            lances.push({ id, pregaoId: p.id, item: it.n, valor, enviadoEm: t, respostaEm: t + (ms ?? 0), ms, conf: { estado: "aceito", prova: "resposta e sala" }, releitura: false, modo });
          } else if (modo === "lenta") {
            acao({ em: t + 4000, pregaoId: p.id, tipo: "resposta", item: it.n, texto: "Sem resposta do portal em 4 s. Não conta como recusa: relendo a sala.", tom: "alerta" });
            acao({ em: t + 5300, pregaoId: p.id, tipo: "releu", item: it.n, texto: "Releitura: o lance está na sala como nosso. Aceito.", tom: "ok" });
            lances.push({ id, pregaoId: p.id, item: it.n, valor, enviadoEm: t, respostaEm: null, ms: null, conf: { estado: "aceito", prova: "releitura da sala" }, releitura: true, modo });
          } else {
            const motivo = "Lance não respeita o intervalo mínimo em relação ao melhor lance.";
            acao({ em: t + 620, pregaoId: p.id, tipo: "resposta", item: it.n, texto: `Portal recusou: ${motivo}`, tom: "erro" });
            lances.push({ id, pregaoId: p.id, item: it.n, valor, enviadoEm: t, respostaEm: t + 620, ms: 620, conf: { estado: "recusado", motivo }, releitura: false, modo });
          }
          melhor = valor;
        }
      });
    });

  // chat dos pregões acompanhados
  const mensagens: MensagemLida[] = [];
  let mseq = 1;
  const msg = (pregao: string, em: number, autor: string, texto: string) => {
    const t = segundo(em);
    mensagens.push({ id: `m${mseq++}`, pregao, em: t, autor, texto, lidaEm: t <= agora ? t + Math.floor(entre(400, 2600)) : null });
  };
  pregoes
    .filter((p) => p.chat)
    .forEach((p) => {
      let t = p.sessao - 2 * MIN;
      msg(p.id, t, "Pregoeiro", FALAS.abertura(p.numero));
      t += Math.floor(entre(30, 70)) * 1000;
      msg(p.id, t, "Pregoeiro", FALAS.aviso());
      p.itens.forEach((it) => {
        t += Math.floor(entre(20, 50)) * 1000;
        if (t < agora) msg(p.id, t, "Pregoeiro", FALAS.intervalo(it.n, it.decremento.toFixed(2).replace(".", ",").replace(/^/, "R$ ")));
      });
      if (p.status === "em_analise") {
        p.itens.forEach((it) => {
          t += Math.floor(entre(4, 11)) * MIN;
          msg(p.id, t, "Sistema", FALAS.sistemaEncerra(it.n));
          if (r() < 0.5) msg(p.id, t, "Pregoeiro", FALAS.analise());
        });
        t += Math.floor(entre(15, 60)) * MIN;
        if (t < agora) msg(p.id, t, "Pregoeiro", r() < 0.5 ? FALAS.diligencia(1) : FALAS.aceito(1));
        if (p.sessao < hoje) {
          msg(p.id, hoje + 9 * HORA + Math.floor(entre(0, 40)) * MIN, "Pregoeiro", FALAS.retoma());
        }
      }
    });
  // nos pregões em análise de hoje, a última fala do pregoeiro sai no mesmo segundo do aviso do sistema
  pregoes
    .filter((p) => p.status === "em_analise" && p.sessao >= hoje)
    .forEach((p, i) => {
      const t = agora - (3 + i * 5) * MIN;
      msg(p.id, t, "Pregoeiro", FALAS.aceito(1));
      msg(p.id, t, "Sistema", "Mensagem registrada no item 1.");
    });
  const visiveis = mensagens.filter((m) => m.em <= agora);

  // seis dias anteriores do chat, para a régua do Marco 3
  const dias: DiaChat[] = Array.from({ length: 6 }, (_, i) => {
    const d = hoje - (6 - i) * DIA;
    const pregoesDia = 7 + Math.floor(r() * 7);
    return { dia: new Date(d).toISOString().slice(0, 10), pregoes: pregoesDia, lidos: pregoesDia, mensagens: 40 + Math.floor(r() * 90) };
  });

  acoes.sort((a, b) => a.em - b.em);
  return { pregoes, acoes: acoes.filter((a) => a.em <= agora), lances: lances.filter((l) => l.enviadoEm <= agora), mensagens: visiveis, dias };
}
