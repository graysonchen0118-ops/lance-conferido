import type { Confirmacao, Fase } from "./robo/tipos";

export type Tom = "ok" | "alerta" | "erro" | "info";
export type PortalId = "A" | "B";
export type StatusPregao = "agendado" | "em_disputa" | "em_analise" | "encerrado";
export type Resposta = "normal" | "lenta" | "perdido" | "recusa";

export interface Item {
  n: number;
  descricao: string;
  unidade: string;
  qtd: number;
  estimado: number;
  piso: number;
  decremento: number;
  foto: string;
}

export interface Pregao {
  id: string;
  numero: string;
  portal: PortalId;
  orgao: string;
  uasg: string;
  objeto: string;
  sessao: number;
  status: StatusPregao;
  robo: boolean;
  chat: boolean;
  itens: Item[];
  novo?: boolean;
}

export interface LanceSala {
  id: string;
  item: number;
  valor: number;
  nosso: boolean;
  fornecedor: string;
  em: number;
}

export interface Sala {
  pregaoId: string;
  fase: Fase;
  fimEm: number;
  lances: LanceSala[];
  escondePosicao: number[];
  entradaEm: number;
}

export interface LanceRobo {
  id: string;
  pregaoId: string;
  item: number;
  valor: number;
  enviadoEm: number;
  respostaEm: number | null;
  ms: number | null;
  conf: Confirmacao | null;
  releitura: boolean;
  modo: Resposta;
}

export type TipoAcao = "entrou" | "leu" | "enviou" | "resposta" | "releu" | "chat";

export interface Acao {
  id: string;
  em: number;
  pregaoId: string;
  tipo: TipoAcao;
  item?: number;
  texto: string;
  tom?: Tom;
}

export interface DiaChat {
  dia: string;
  pregoes: number;
  lidos: number;
  mensagens: number;
}
