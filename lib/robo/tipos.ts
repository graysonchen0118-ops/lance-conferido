// O que o robô sabe de uma sala de disputa. Mesmo formato no worker e no painel.

export type Fase = "aberta" | "prorrogacao" | "encerrada";

export interface ItemLido {
  numero: number;
  melhorLance: number | null;
  nossoLance: number | null;
  nossaPosicao: number | null;
  tempoRestante: number | null;
  fase: Fase | null;
}

export interface LeituraSala {
  pregao: string;
  em: number;
  itens: ItemLido[];
}

export interface LanceEnviado {
  pregao: string;
  item: number;
  valor: number;
  em: number;
}

export type RespostaPortal = { ok: true; protocolo?: string } | { ok: false; mensagem: string };

export type Confirmacao =
  | { estado: "aceito"; prova: "resposta e sala" | "releitura da sala" }
  | { estado: "recusado"; motivo: string }
  | { estado: "sem_resposta"; proximo: string };

export interface Mensagem {
  id: string;
  pregao: string;
  em: number;
  autor: string;
  texto: string;
}

export interface Cursor {
  pregao: string;
  ate: number;
  noLimite: string[];
}
