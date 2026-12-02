// Simula, no navegador, as duas pontas: o portal (sala, concorrentes, chat do pregoeiro)
// e o robô (leitura conferida, lance, confirmação, leitura do chat por pregão).
// O robô decide com as mesmas funções de lib/robo que o worker usa.
import type { Acao, DiaChat, LanceRobo, LanceSala, Pregao, Resposta, Sala, Tom } from "./tipos";
import type { Cursor, LeituraSala, RespostaPortal } from "./robo/tipos";
import { confirmarLance, podeDarLance } from "./robo/confirmar";
import { conferirLeitura, type ItemConferido } from "./robo/conferir";
import { lerChat, segundo } from "./robo/chat";
import { decidirLance } from "./robo/decidir";
import { semear, inicioDoDia, type MensagemLida } from "./mock/semente";
import { FALAS } from "./mock/catalogo";
import { centavos, real, rng } from "./util";

const CHAVE = "lance-conferido-1";
const LIMITE_RESPOSTA = 4000;
const PRORROGA = 120_000;

export interface Leitura {
  em: number;
  itens: ItemConferido[];
}

interface Pendente {
  lanceId: string;
  registraEm: number | null;
  respondeEm: number | null;
  resposta: RespostaPortal | null;
  etapa: "enviado" | "relendo" | "fim";
  relerEm: number;
  registrado: boolean;
}

export interface Estado {
  criadoEm: number;
  agora: number;
  pregoes: Pregao[];
  salas: Record<string, Sala>;
  leituras: Record<string, Leitura>;
  lances: LanceRobo[];
  pendentes: Pendente[];
  acoes: Acao[];
  mensagens: MensagemLida[];
  cursores: Record<string, Cursor>;
  dias: DiaChat[];
  proxima: Record<string, Resposta>;
  pisoAvisado: string[];
  roboLigado: boolean;
  seq: number;
  sorte: number;
  ultimaLeituraLog: Record<string, number>;
  proximaDecisao: Record<string, number>;
  proximoConcorrente: Record<string, number>;
  proximaMensagem: number;
  proximaLeituraChat: number;
}

export interface Toast {
  id: number;
  tom: Tom;
  texto: string;
}

const FORNECEDORES = ["Fornecedor 2", "Fornecedor 3", "Fornecedor 5", "Fornecedor 6", "Fornecedor 8", "Fornecedor 11"];

export class Motor {
  e: Estado;
  toasts: Toast[] = [];
  private ouvintes = new Set<() => void>();
  private r: () => number;
  private gravadoEm = 0;
  private toastSeq = 1;

  constructor(e: Estado) {
    this.e = e;
    this.r = rng(e.sorte);
  }

  static novo(agora: number): Motor {
    const s = semear(agora);
    const e: Estado = {
      criadoEm: agora,
      agora,
      ...s,
      salas: {},
      leituras: {},
      pendentes: [],
      cursores: {},
      proxima: {},
      pisoAvisado: [],
      roboLigado: true,
      seq: 1,
      sorte: 7,
      ultimaLeituraLog: {},
      proximaDecisao: {},
      proximoConcorrente: {},
      proximaMensagem: agora + 6000,
      proximaLeituraChat: agora + 1500,
    };
    for (const p of e.pregoes) {
      const ms = e.mensagens.filter((m) => m.pregao === p.id && m.lidaEm != null);
      if (ms.length) {
        const fim = Math.max(...ms.map((m) => m.em));
        e.cursores[p.id] = { pregao: p.id, ate: fim, noLimite: ms.filter((m) => m.em === fim).map((m) => m.id) };
      }
    }
    const m = new Motor(e);
    for (const p of e.pregoes.filter((x) => x.status === "em_disputa")) m.abreSala(p, agora, true);
    return m;
  }

  static carrega(agora: number): Motor {
    try {
      const txt = sessionStorage.getItem(CHAVE);
      if (txt) {
        const e = JSON.parse(txt) as Estado;
        if (agora - e.criadoEm < 2 * 3600_000 && Array.isArray(e.pregoes)) return new Motor(e);
      }
    } catch {
      /* começa do zero */
    }
    return Motor.novo(agora);
  }

  // ---------- assinatura (useSyncExternalStore) ----------
  assina = (fn: () => void) => {
    this.ouvintes.add(fn);
    return () => this.ouvintes.delete(fn);
  };
  private muda() {
    this.e = { ...this.e };
    this.ouvintes.forEach((f) => f());
  }
  salva() {
    this.grava(Date.now(), true);
  }
  private grava(agora: number, ja = false) {
    if (!ja && agora - this.gravadoEm < 4000) return;
    this.gravadoEm = agora;
    try {
      sessionStorage.setItem(CHAVE, JSON.stringify(this.e));
    } catch {
      /* sem espaço: segue só em memória */
    }
  }
  aviso(tom: Tom, texto: string) {
    const id = this.toastSeq++;
    this.toasts = [...this.toasts, { id, tom, texto }].slice(-3);
    this.muda();
    setTimeout(() => this.fechaAviso(id), 4200);
  }
  fechaAviso(id: number) {
    this.toasts = this.toasts.filter((t) => t.id !== id);
    this.muda();
  }

  private id(p: string) {
    return `${p}${this.e.seq++}`;
  }
  private acao(a: Omit<Acao, "id">) {
    this.e.acoes = [...this.e.acoes, { ...a, id: this.id("n") }];
    if (this.e.acoes.length > 1400) this.e.acoes = this.e.acoes.slice(-1200);
  }
  pregao(id: string) {
    return this.e.pregoes.find((p) => p.id === id);
  }

  // ---------- portal: a sala ----------
  abreSala(p: Pregao, agora: number, inicial = false) {
    const lances: LanceSala[] = [];
    const inicio = inicial ? p.sessao : agora;
    p.itens.forEach((it) => {
      let v = centavos(it.estimado * (0.96 + this.r() * 0.05));
      const n = 3 + Math.floor(this.r() * 3);
      for (let k = 0; k < n; k++) {
        const nosso = k === n - 2;
        lances.push({ id: this.id("s"), item: it.n, valor: v, nosso, fornecedor: nosso ? "Nós" : FORNECEDORES[Math.floor(this.r() * FORNECEDORES.length)], em: inicio + k * 9000 });
        v = centavos(v - it.decremento * (1 + Math.floor(this.r() * 3)));
      }
    });
    const duracao = (16 + Math.floor(this.r() * 8)) * 60_000;
    const sala: Sala = { pregaoId: p.id, fase: "aberta", fimEm: inicio + duracao, lances, escondePosicao: p.itens.length > 2 ? [p.itens[p.itens.length - 1].n] : [], entradaEm: agora };
    this.e.salas = { ...this.e.salas, [p.id]: sala };
    p.status = "em_disputa";
    this.e.proximoConcorrente[p.id] = agora + 1800 + this.r() * 2000;
    return sala;
  }

  private melhor(sala: Sala, item: number) {
    const ls = sala.lances.filter((l) => l.item === item);
    return ls.reduce<LanceSala | null>((m, l) => (!m || l.valor < m.valor || (l.valor === m.valor && l.em < m.em) ? l : m), null);
  }
  private nossoUltimo(sala: Sala, item: number) {
    const ls = sala.lances.filter((l) => l.item === item && l.nosso);
    return ls.length ? ls.reduce((m, l) => (l.valor < m.valor ? l : m)) : null;
  }
  posicao(sala: Sala, item: number) {
    const porFornecedor = new Map<string, LanceSala>();
    sala.lances
      .filter((l) => l.item === item)
      .forEach((l) => {
        const a = porFornecedor.get(l.fornecedor);
        if (!a || l.valor < a.valor || (l.valor === a.valor && l.em < a.em)) porFornecedor.set(l.fornecedor, l);
      });
    const ordem = [...porFornecedor.values()].sort((a, b) => a.valor - b.valor || a.em - b.em);
    const k = ordem.findIndex((l) => l.nosso);
    return k < 0 ? null : k + 1;
  }

  /** O que a tela da sala mostra agora. */
  tela(sala: Sala, agora: number): LeituraSala {
    const p = this.pregao(sala.pregaoId)!;
    const resta = sala.fase === "encerrada" ? 0 : Math.max(0, Math.round((sala.fimEm - agora) / 1000));
    return {
      pregao: p.numero,
      em: agora,
      itens: p.itens.map((it) => ({
        numero: it.n,
        melhorLance: this.melhor(sala, it.n)?.valor ?? null,
        nossoLance: this.nossoUltimo(sala, it.n)?.valor ?? null,
        nossaPosicao: this.posicao(sala, it.n),
        tempoRestante: resta,
        fase: sala.fase,
      })),
    };
  }
  /** O que o portal manda à sala pela rede. Num dos itens ele não manda a posição. */
  dados(sala: Sala, agora: number): LeituraSala {
    const t = this.tela(sala, agora);
    return { ...t, itens: t.itens.map((i) => (sala.escondePosicao.includes(i.numero) ? { ...i, nossaPosicao: null } : i)) };
  }

  // ---------- o relógio ----------
  tick(agora: number) {
    this.e.agora = agora;
    for (const sala of Object.values(this.e.salas)) this.passoSala(sala, agora);
    this.passoChat(agora);
    this.muda();
    this.grava(agora);
  }

  private passoSala(sala: Sala, agora: number) {
    const p = this.pregao(sala.pregaoId);
    if (!p) return;
    if (sala.fase !== "encerrada" && agora >= sala.fimEm) {
      sala.fase = "encerrada";
      p.status = "em_analise";
      p.itens.forEach((it) => this.novaMensagem(p.id, agora, "Sistema", FALAS.sistemaEncerra(it.n)));
      this.acao({ em: agora, pregaoId: p.id, tipo: "leu", texto: `Fase de lances encerrada no pregão ${p.numero}. Robô fica no chat.`, tom: "info" });
    }
    // concorrentes
    if (sala.fase !== "encerrada" && agora >= (this.e.proximoConcorrente[p.id] ?? 0)) {
      this.e.proximoConcorrente[p.id] = agora + 2600 + this.r() * 4200;
      const armado = (this.e.proxima[p.id] ?? "normal") !== "normal";
      const chao = (x: Pregao["itens"][number]) => x.piso - x.decremento * (x.n % 2 === 0 ? 6 : -3);
      const cabe = (x: Pregao["itens"][number]) => {
        const mx = this.melhor(sala, x.n);
        return !!mx && centavos(mx.valor - x.decremento) >= chao(x);
      };
      // com um teste armado, o concorrente cobre um item em que ainda pode cobrir
      const it = armado ? (p.itens.find(cabe) ?? p.itens[0]) : p.itens[Math.floor(this.r() * p.itens.length)];
      const m = this.melhor(sala, it.n);
      if (m) {
        const v = centavos(m.valor - it.decremento * (armado ? 1 : 1 + Math.floor(this.r() * 2)));
        if (v >= chao(it)) {
          sala.lances.push({ id: this.id("s"), item: it.n, valor: v, nosso: false, fornecedor: FORNECEDORES[Math.floor(this.r() * FORNECEDORES.length)], em: agora });
          this.e.proximaDecisao[`${p.id}:${it.n}`] = agora + (armado ? 1300 : 1300 + this.r() * 1500);
          this.prorroga(sala, p, it.n, agora);
        }
      }
    }
    this.passoRobo(sala, p, agora);
  }

  private prorroga(sala: Sala, p: Pregao, item: number, agora: number) {
    if (sala.fimEm - agora <= PRORROGA) {
      if (sala.fase !== "prorrogacao") this.novaMensagem(p.id, agora, "Sistema", FALAS.sistemaProrroga(item));
      sala.fase = "prorrogacao";
      sala.fimEm = agora + PRORROGA;
    }
  }

  private passoRobo(sala: Sala, p: Pregao, agora: number) {
    // 1. respostas e releituras dos lances que estão no caminho
    for (const pe of this.e.pendentes) {
      if (pe.etapa === "fim") continue;
      const l = this.e.lances.find((x) => x.id === pe.lanceId);
      if (!l || l.pregaoId !== p.id) continue;
      if (!pe.registrado && pe.registraEm != null && agora >= pe.registraEm && sala.fase !== "encerrada") {
        pe.registrado = true;
        sala.lances.push({ id: this.id("s"), item: l.item, valor: l.valor, nosso: true, fornecedor: "Nós", em: pe.registraEm });
        this.prorroga(sala, p, l.item, agora);
      }
      if (pe.etapa === "enviado" && pe.respondeEm != null && agora >= pe.respondeEm) {
        l.respostaEm = pe.respondeEm;
        l.ms = pe.respondeEm - l.enviadoEm;
        l.conf = confirmarLance({ pregao: p.numero, item: l.item, valor: l.valor, em: l.enviadoEm }, pe.resposta, this.tela(sala, agora));
        pe.etapa = "fim";
        if (l.conf.estado === "aceito") this.acao({ em: agora, pregaoId: p.id, tipo: "resposta", item: l.item, texto: `Portal respondeu em ${l.ms} ms e a sala mostra ${real(l.valor)} como nosso. Aceito.`, tom: "ok" });
        else if (l.conf.estado === "recusado") {
          this.acao({ em: agora, pregaoId: p.id, tipo: "resposta", item: l.item, texto: `Portal recusou ${real(l.valor)}: ${l.conf.motivo}`, tom: "erro" });
          this.e.proximaDecisao[`${p.id}:${l.item}`] = agora + 2500;
        }
        continue;
      }
      if (pe.etapa === "enviado" && agora >= l.enviadoEm + LIMITE_RESPOSTA) {
        l.conf = { estado: "sem_resposta", proximo: "reler a sala antes de qualquer lance novo" };
        pe.etapa = "relendo";
        pe.relerEm = agora + 2500;
        this.acao({ em: agora, pregaoId: p.id, tipo: "resposta", item: l.item, texto: `Sem resposta do portal em 4 s para ${real(l.valor)}. Não conta como recusa: relendo a sala.`, tom: "alerta" });
        continue;
      }
      if (pe.etapa === "relendo" && agora >= pe.relerEm) {
        l.conf = confirmarLance({ pregao: p.numero, item: l.item, valor: l.valor, em: l.enviadoEm }, null, this.tela(sala, agora));
        l.releitura = true;
        pe.etapa = "fim";
        if (l.conf.estado === "aceito") this.acao({ em: agora, pregaoId: p.id, tipo: "releu", item: l.item, texto: `Releitura: ${real(l.valor)} está na sala como nosso. Aceito, sem lance repetido.`, tom: "ok" });
        else this.acao({ em: agora, pregaoId: p.id, tipo: "releu", item: l.item, texto: `Releitura: ${real(l.valor)} não está na sala. Nada foi registrado; o próximo valor sai da sala como ela está.`, tom: "alerta" });
        this.e.proximaDecisao[`${p.id}:${l.item}`] = agora + 1800;
      }
    }
    this.e.pendentes = this.e.pendentes.filter((x) => x.etapa !== "fim" || agora - (this.e.lances.find((l) => l.id === x.lanceId)?.enviadoEm ?? 0) < 60_000);

    // 2. leitura conferida
    const leitura = { em: agora, itens: conferirLeitura(this.dados(sala, agora), this.tela(sala, agora)) };
    this.e.leituras = { ...this.e.leituras, [p.id]: leitura };
    if (agora - (this.e.ultimaLeituraLog[p.id] ?? 0) > 15_000 && sala.fase !== "encerrada") {
      this.e.ultimaLeituraLog[p.id] = agora;
      const bate = leitura.itens.every((i) => i.diverge.length === 0);
      this.acao({ em: agora, pregaoId: p.id, tipo: "leu", texto: `Sala lida: ${leitura.itens.length} itens, melhor lance, posição, tempo e fase. ${bate ? "Tudo bate com a tela." : "Há diferença com a tela."}`, tom: bate ? "info" : "alerta" });
    }

    // 3. decisão e lance
    if (!this.e.roboLigado || !p.robo || sala.fase === "encerrada") return;
    for (const c of leitura.itens) {
      const it = p.itens.find((x) => x.n === c.numero)!;
      const chave = `${p.id}:${it.n}`;
      if (agora < (this.e.proximaDecisao[chave] ?? 0)) continue;
      const doItem = this.e.lances.filter((l) => l.pregaoId === p.id && l.item === it.n);
      const ultimo = doItem[doItem.length - 1];
      const noCaminho = this.e.pendentes.some((pe) => pe.etapa !== "fim" && doItem.some((l) => l.id === pe.lanceId));
      if (noCaminho || !podeDarLance(ultimo?.conf ?? undefined, ultimo?.releitura ?? false)) continue;
      const valor = decidirLance(c.item, it.piso, it.decremento);
      if (valor === null) {
        if (c.item.nossaPosicao !== 1 && c.item.melhorLance !== null && !this.e.pisoAvisado.includes(chave)) {
          this.e.pisoAvisado = [...this.e.pisoAvisado, chave];
          this.acao({ em: agora, pregaoId: p.id, tipo: "leu", item: it.n, texto: `Item ${it.n}: melhor lance ${real(c.item.melhorLance)} já está abaixo do piso de ${real(it.piso)}. Robô não cobre.`, tom: "alerta" });
        }
        continue;
      }
      this.enviaLance(p, it.n, valor, agora);
    }
  }

  private enviaLance(p: Pregao, item: number, valor: number, agora: number) {
    const modo = this.e.proxima[p.id] ?? "normal";
    if (this.e.proxima[p.id]) {
      const { [p.id]: _, ...resto } = this.e.proxima;
      this.e.proxima = resto;
    }
    const l: LanceRobo = { id: this.id("l"), pregaoId: p.id, item, valor, enviadoEm: agora, respostaEm: null, ms: null, conf: null, releitura: false, modo };
    this.e.lances = [...this.e.lances, l];
    const lat = 260 + Math.floor(this.r() * 700);
    const pe: Pendente = { lanceId: l.id, registraEm: null, respondeEm: null, resposta: null, etapa: "enviado", relerEm: 0, registrado: false };
    if (modo === "normal") {
      pe.registraEm = agora + lat - 120;
      pe.respondeEm = agora + lat;
      pe.resposta = { ok: true, protocolo: String(100000 + Math.floor(this.r() * 899999)) };
    } else if (modo === "lenta") {
      pe.registraEm = agora + 700;
    } else if (modo === "recusa") {
      pe.respondeEm = agora + lat;
      pe.resposta = { ok: false, mensagem: "Lance não respeita o intervalo mínimo em relação ao melhor lance." };
    }
    // "perdido": o portal não recebe e não responde
    this.e.pendentes = [...this.e.pendentes, pe];
    this.e.proximaDecisao[`${p.id}:${item}`] = agora + 1200;
    this.acao({ em: agora, pregaoId: p.id, tipo: "enviou", item, texto: `Lance de ${real(valor)} enviado no item ${item}${modo === "normal" ? "." : ", com o portal em teste: " + ROTULO_RESPOSTA[modo].toLowerCase() + "."}`, tom: "info" });
  }

  // ---------- chat ----------
  private novaMensagem(pregao: string, agora: number, autor: string, texto: string) {
    this.e.mensagens = [...this.e.mensagens, { id: this.id("m"), pregao, em: segundo(agora), autor, texto, lidaEm: null }];
  }

  private passoChat(agora: number) {
    const acompanhados = this.e.pregoes.filter((p) => p.chat);
    if (agora >= this.e.proximaMensagem && acompanhados.length) {
      this.e.proximaMensagem = agora + 7000 + this.r() * 9000;
      const vivos = acompanhados.filter((p) => p.status === "em_disputa" || p.status === "em_analise");
      const p = (vivos.length ? vivos : acompanhados)[Math.floor(this.r() * (vivos.length || acompanhados.length))];
      const it = p.itens[Math.floor(this.r() * p.itens.length)].n;
      const falas = p.status === "em_disputa" ? [FALAS.intervalo(it, real(p.itens[it - 1].decremento)), FALAS.aviso()] : [FALAS.analise(), FALAS.documentos(it), FALAS.diligencia(it), FALAS.aceito(it), FALAS.suspende()];
      this.novaMensagem(p.id, agora, "Pregoeiro", falas[Math.floor(this.r() * falas.length)]);
      if (this.r() < 0.3) this.novaMensagem(p.id, agora, "Sistema", `Mensagem registrada no item ${it}.`);
    }
    if (agora < this.e.proximaLeituraChat) return;
    this.e.proximaLeituraChat = agora + 2500;
    for (const p of acompanhados) {
      const { novas, cursor } = lerChat(p.id, this.e.mensagens, this.e.cursores[p.id]);
      if (!novas.length) continue;
      const ids = new Set(novas.map((m) => m.id));
      this.e.mensagens = this.e.mensagens.map((m) => (ids.has(m.id) ? { ...m, lidaEm: agora } : m));
      this.e.cursores = { ...this.e.cursores, [p.id]: cursor };
      this.acao({ em: agora, pregaoId: p.id, tipo: "chat", texto: `Chat do ${p.numero}: ${novas.length === 1 ? "1 mensagem nova lida" : `${novas.length} mensagens novas lidas`}${novas.length > 1 && novas.every((m) => m.em === novas[0].em) ? ", no mesmo segundo" : ""}.`, tom: "info" });
    }
  }

  // ---------- ações da equipe ----------
  setProxima(pregaoId: string, modo: Resposta) {
    this.e.proxima = { ...this.e.proxima, [pregaoId]: modo };
    // com um teste armado, um concorrente cobre logo e o robô responde em seguida
    if (modo !== "normal") {
      const p = this.pregao(pregaoId);
      this.e.proximoConcorrente[pregaoId] = this.e.agora + 600;
      p?.itens.forEach((it) => {
        const k = `${pregaoId}:${it.n}`;
        this.e.proximaDecisao[k] = Math.max(this.e.proximaDecisao[k] ?? 0, this.e.agora + 2000);
      });
    }
    this.muda();
  }
  alternaRoboGeral() {
    this.e.roboLigado = !this.e.roboLigado;
    this.aviso(this.e.roboLigado ? "ok" : "alerta", this.e.roboLigado ? "Robô ligado: volta a ler e a dar lances." : "Robô em pausa: continua lendo, sem dar lances.");
    this.grava(Date.now(), true);
  }
  alternaRobo(id: string) {
    const p = this.pregao(id);
    if (!p) return;
    p.robo = !p.robo;
    this.e.pregoes = [...this.e.pregoes];
    this.aviso("info", p.robo ? `Robô volta a dar lances no ${p.numero}.` : `Robô só observa o ${p.numero}.`);
    this.grava(Date.now(), true);
  }
  alternaChat(id: string) {
    const p = this.pregao(id);
    if (!p) return;
    p.chat = !p.chat;
    this.e.pregoes = [...this.e.pregoes];
    this.muda();
    this.grava(Date.now(), true);
  }
  criaPregao(d: Omit<Pregao, "id" | "status" | "robo" | "chat" | "novo">) {
    const id = `pe-n${this.e.seq++}`;
    this.e.pregoes = [{ ...d, id, status: "agendado", robo: true, chat: true, novo: true }, ...this.e.pregoes];
    this.aviso("ok", `Pregão ${d.numero} acompanhado. O robô entra na sala no horário da sessão.`);
    this.grava(Date.now(), true);
    return id;
  }
  editaPregao(id: string, patch: Partial<Pregao>) {
    this.e.pregoes = this.e.pregoes.map((p) => (p.id === id ? { ...p, ...patch } : p));
    this.aviso("ok", "Alterações salvas.");
    this.grava(Date.now(), true);
  }
  removePregao(id: string) {
    const p = this.pregao(id);
    this.e.pregoes = this.e.pregoes.filter((x) => x.id !== id);
    const { [id]: _, ...salas } = this.e.salas;
    this.e.salas = salas;
    this.aviso("info", `Pregão ${p?.numero ?? ""} saiu da lista do robô.`);
    this.grava(Date.now(), true);
  }
  /** Simula a abertura da sessão de um pregão agendado. */
  abreSessao(id: string, agora: number) {
    const p = this.pregao(id);
    if (!p) return;
    p.sessao = agora;
    p.chat = true;
    this.abreSala(p, agora);
    this.novaMensagem(p.id, agora, "Pregoeiro", FALAS.abertura(p.numero));
    this.e.pregoes = [...this.e.pregoes];
    this.muda();
    this.grava(agora, true);
  }
  registraEntrada(id: string, agora: number) {
    const p = this.pregao(id);
    if (!p) return;
    if (!this.e.salas[id] || this.e.salas[id].fase === "encerrada") this.abreSala(p, agora);
    else this.e.salas[id].entradaEm = agora;
    this.acao({ em: agora, pregaoId: id, tipo: "entrou", texto: `Pregão ${p.numero} achado na tela de propostas. Sala de disputa aberta com ${p.itens.length} itens.`, tom: "info" });
    this.muda();
    this.grava(agora, true);
  }
  reinicia() {
    try {
      sessionStorage.removeItem(CHAVE);
    } catch {
      /* nada */
    }
  }

  // ---------- leituras para as telas ----------
  hojeDesde(agora: number) {
    return inicioDoDia(agora);
  }
}

export const ROTULO_RESPOSTA: Record<Resposta, string> = {
  normal: "Responde normal",
  lenta: "Registra e não responde",
  recusa: "Recusa o lance",
  perdido: "Perde o lance no caminho",
};
