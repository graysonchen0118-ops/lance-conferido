import { expect, test } from "@playwright/test";
import { confirmarLance, podeDarLance } from "../lib/robo/confirmar";
import { conferirLeitura } from "../lib/robo/conferir";
import { lerChat } from "../lib/robo/chat";
import { decidirLance } from "../lib/robo/decidir";
import type { ItemLido, LeituraSala, Mensagem } from "../lib/robo/tipos";

const item = (p: Partial<ItemLido> = {}): ItemLido => ({ numero: 1, melhorLance: 27.4, nossoLance: 27.35, nossaPosicao: 1, tempoRestante: 300, fase: "aberta", ...p });
const sala = (...itens: ItemLido[]): LeituraSala => ({ pregao: "058/2026", em: 0, itens });
const lance = { pregao: "058/2026", item: 1, valor: 27.35, em: 0 };

test.describe("confirmação do lance", () => {
  test("aceito quando a resposta e a sala concordam", () => {
    expect(confirmarLance(lance, { ok: true }, sala(item()))).toEqual({ estado: "aceito", prova: "resposta e sala" });
  });
  test("recusa guarda o motivo escrito pelo portal", () => {
    const r = confirmarLance(lance, { ok: false, mensagem: "Lance não respeita o intervalo mínimo." }, sala(item({ nossoLance: 27.45 })));
    expect(r).toEqual({ estado: "recusado", motivo: "Lance não respeita o intervalo mínimo." });
  });
  test("sem resposta nunca vira recusa", () => {
    const r = confirmarLance(lance, null, sala(item({ nossoLance: 27.45, nossaPosicao: 2 })));
    expect(r.estado).toBe("sem_resposta");
  });
  test("sem resposta, mas o lance está na sala: aceito pela releitura", () => {
    expect(confirmarLance(lance, null, sala(item()))).toEqual({ estado: "aceito", prova: "releitura da sala" });
  });
  test("resposta de sucesso sem o lance na sala ainda não é aceito", () => {
    expect(confirmarLance(lance, { ok: true }, sala(item({ nossoLance: 27.45 }))).estado).toBe("sem_resposta");
  });
  test("depois de um sem resposta, só dá lance de novo após reler a sala", () => {
    const sr = { estado: "sem_resposta" as const, proximo: "" };
    expect(podeDarLance(sr, false)).toBe(false);
    expect(podeDarLance(sr, true)).toBe(true);
  });
});

test.describe("leitura conferida", () => {
  test("cada campo vem dos dados e bate com a tela", () => {
    const [c] = conferirLeitura(sala(item()), sala(item()));
    expect(c.diverge).toEqual([]);
    expect(Object.values(c.fonte).every((f) => f === "dados")).toBe(true);
  });
  test("campo que o portal esconde é lido da tela", () => {
    const [c] = conferirLeitura(sala(item({ nossaPosicao: null })), sala(item({ nossaPosicao: 2 })));
    expect(c.fonte.nossaPosicao).toBe("tela");
    expect(c.item.nossaPosicao).toBe(2);
  });
  test("diferença entre dados e tela aparece na conferência", () => {
    const [c] = conferirLeitura(sala(item({ melhorLance: 27.3 })), sala(item()));
    expect(c.diverge).toEqual(["melhorLance"]);
  });
});

test.describe("chat por pregão", () => {
  const m = (id: string, pregao: string, em: number): Mensagem => ({ id, pregao, em, autor: "Pregoeiro", texto: id });
  test("duas mensagens no mesmo segundo: nenhuma some, nenhuma repete", () => {
    const a = lerChat("p1", [m("a", "p1", 1000)]);
    const b = lerChat("p1", [m("a", "p1", 1000), m("b", "p1", 1000)], a.cursor);
    expect(b.novas.map((x) => x.id)).toEqual(["b"]);
    expect(lerChat("p1", [m("a", "p1", 1000), m("b", "p1", 1000)], b.cursor).novas).toEqual([]);
  });
  test("cada pregão anda com o próprio marcador", () => {
    const todas = [m("a", "p1", 1000), m("b", "p2", 5000), m("c", "p1", 2000)];
    const p1 = lerChat("p1", todas);
    expect(p1.novas.map((x) => x.id)).toEqual(["a", "c"]);
    expect(lerChat("p2", todas).novas.map((x) => x.id)).toEqual(["b"]);
  });
});

test.describe("regra de lance", () => {
  test("cobre o primeiro lugar pelo decremento mínimo", () => {
    expect(decidirLance(item({ nossaPosicao: 2 }), 20, 0.05)).toBe(27.35);
  });
  test("nunca vai abaixo do piso", () => {
    expect(decidirLance(item({ nossaPosicao: 2, melhorLance: 20.02 }), 20, 0.05)).toBeNull();
  });
});
