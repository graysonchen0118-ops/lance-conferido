// Portal de teste: a página gravada da sala e uma rede falsa que responde como o portal manda.
import fs from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import type { ItemLido, LeituraSala } from "../lib/robo/tipos";

export type Modo = "aceita" | "recusa" | "registra_e_cala" | "perde";
const HTML = fs.readFileSync(path.join(__dirname, "fixtures/portal.html"), "utf8");

export async function portalDeTeste(page: Page, o: { modo?: Modo; escondePosicaoDoItem?: number } = {}) {
  const itens: ItemLido[] = [
    { numero: 1, melhorLance: 27.4, nossoLance: 27.45, nossaPosicao: 2, tempoRestante: 581, fase: "aberta" },
    { numero: 2, melhorLance: 0.49, nossoLance: 0.49, nossaPosicao: 1, tempoRestante: 581, fase: "aberta" },
    { numero: 3, melhorLance: 23.8, nossoLance: 24.1, nossaPosicao: 3, tempoRestante: 581, fase: "aberta" },
  ];
  const estado = { modo: o.modo ?? "aceita", itens };
  const leitura = (esconde: boolean): LeituraSala => ({
    pregao: "058/2026",
    em: Date.now(),
    itens: estado.itens.map((i) => (esconde && i.numero === o.escondePosicaoDoItem ? { ...i, nossaPosicao: null } : { ...i })),
  });
  const registra = (item: number, valor: number) => {
    const i = estado.itens.find((x) => x.numero === item)!;
    i.nossoLance = valor;
    if (valor < (i.melhorLance ?? Infinity)) {
      i.melhorLance = valor;
      i.nossaPosicao = 1;
    }
  };
  await page.route("https://portal.teste/**", async (route) => {
    const url = route.request().url();
    if (url.endsWith("/sala/estado")) return route.fulfill({ json: { ...leitura(true), tela: leitura(false) } });
    if (url.endsWith("/lance")) {
      const { item, valor } = JSON.parse(route.request().postData() ?? "{}");
      const v = Number(String(valor).replace(",", "."));
      if (estado.modo === "aceita") {
        registra(item, v);
        return route.fulfill({ json: { ok: true, protocolo: "778213" } });
      }
      if (estado.modo === "recusa") return route.fulfill({ json: { ok: false, mensagem: "Lance não respeita o intervalo mínimo em relação ao melhor lance." } });
      if (estado.modo === "registra_e_cala") registra(item, v);
      return; // o portal não responde
    }
    return route.fulfill({ contentType: "text/html", body: HTML });
  });
  await page.goto("https://portal.teste/propostas");
  return estado;
}
