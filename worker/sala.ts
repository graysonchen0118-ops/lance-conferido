// Worker: as mesmas regras de lib/robo, agora agindo num navegador de verdade com Playwright.
// Um adaptador por portal; os dois portais da primeira etapa usam o mesmo sistema.
import type { Page, Response } from "@playwright/test";
import { confirmarLance } from "../lib/robo/confirmar";
import { conferirLeitura } from "../lib/robo/conferir";
import type { Fase, ItemLido, LanceEnviado, LeituraSala, RespostaPortal } from "../lib/robo/tipos";

export const reais = (txt: string) => {
  const limpo = txt.replace(/[^\d,]/g, "").replace(",", ".");
  return limpo ? Number(limpo) : null;
};
const segundos = (txt: string) => {
  const m = txt.match(/(\d+):(\d{2})/);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
};
const fase = (txt: string): Fase | null => (/prorroga/i.test(txt) ? "prorrogacao" : /encerrad/i.test(txt) ? "encerrada" : /abert/i.test(txt) ? "aberta" : null);

/** Acha o pregão na tela de propostas e abre a sala de disputa. */
export async function entrarNaSala(page: Page, numero: string) {
  const linha = page.getByRole("row").filter({ hasText: numero });
  await linha.getByRole("button", { name: "Sala de disputa" }).click();
  await page.locator("[data-sala]").waitFor();
}

/** Guarda o último estado que o portal mandou à sala pela rede. */
export function escutarSala(page: Page) {
  let ultima: LeituraSala | null = null;
  page.on("response", async (r) => {
    if (!r.url().endsWith("/sala/estado")) return;
    try {
      ultima = (await r.json()) as LeituraSala;
    } catch {
      /* resposta cortada: fica a anterior */
    }
  });
  return () => ultima;
}

/** O que a tela mostra, linha por linha. */
export async function lerTela(page: Page, pregao: string): Promise<LeituraSala> {
  const f = fase(await page.locator("[data-fase]").innerText());
  const t = segundos(await page.locator("[data-tempo]").innerText());
  const itens: ItemLido[] = [];
  for (const l of await page.locator("tr[data-item]").all()) {
    const pos = await l.locator("[data-posicao]").innerText();
    itens.push({
      numero: Number(await l.getAttribute("data-item")),
      melhorLance: reais(await l.locator("[data-melhor]").innerText()),
      nossoLance: reais(await l.locator("[data-nosso]").innerText()),
      nossaPosicao: /\d/.test(pos) ? Number(pos.replace(/\D/g, "")) : null,
      tempoRestante: t,
      fase: f,
    });
  }
  return { pregao, em: Date.now(), itens };
}

/** Leitura conferida: dados da rede quando existem, tela quando o portal esconde algo. */
export async function lerSala(page: Page, pregao: string, dados: () => LeituraSala | null) {
  const tela = await lerTela(page, pregao);
  return conferirLeitura(dados() ?? tela, tela);
}

/** Envia o lance e só devolve aceito quando a resposta e a sala concordam. */
export async function darLance(page: Page, lance: LanceEnviado, limiteMs = 4000) {
  const ehLance = (r: Response) =>
    r.url().endsWith("/lance") && r.request().method() === "POST";
  const resposta = page
    .waitForResponse(ehLance, { timeout: limiteMs })
    .then((r) => r.json() as Promise<RespostaPortal>)
    .catch(() => null);
  const linha = page.locator(`tr[data-item="${lance.item}"]`);
  const valor = lance.valor.toFixed(2).replace(".", ",");
  await linha.locator('input[name="valor"]').fill(valor);
  await linha.getByRole("button", { name: "Enviar lance" }).click();
  const r = await resposta;
  // a resposta costuma chegar antes de a tela se atualizar:
  // espera a sala mostrar o lance, com limite
  await linha
    .locator("[data-nosso]")
    .filter({ hasText: valor })
    .waitFor({ timeout: r?.ok ? 1500 : 900 })
    .catch(() => undefined);
  return confirmarLance(lance, r, await lerTela(page, lance.pregao));
}
