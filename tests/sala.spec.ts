import { expect, test } from "@playwright/test";
import { darLance, entrarNaSala, escutarSala, lerSala } from "../worker/sala";
import { portalDeTeste } from "./portal";

const lance = (valor: number) => ({ pregao: "058/2026", item: 1, valor, em: Date.now() });

test("acha o pregão na tela de propostas e entra na sala", async ({ page }) => {
  await portalDeTeste(page);
  await entrarNaSala(page, "058/2026");
  await expect(page.locator("tr[data-item]")).toHaveCount(3);
});

test("lê a sala e cada item bate com a tela, mesmo com a posição escondida", async ({ page }) => {
  await portalDeTeste(page, { escondePosicaoDoItem: 3 });
  const dados = escutarSala(page);
  await entrarNaSala(page, "058/2026");
  await expect.poll(() => dados()).not.toBeNull();
  const leitura = await lerSala(page, "058/2026", dados);
  expect(leitura.every((i) => i.diverge.length === 0)).toBe(true);
  expect(leitura[2].fonte.nossaPosicao).toBe("tela");
  expect(leitura[2].item.nossaPosicao).toBe(3);
});

test("lance aceito: resposta do portal e sala concordam", async ({ page }) => {
  await portalDeTeste(page, { modo: "aceita" });
  await entrarNaSala(page, "058/2026");
  expect(await darLance(page, lance(27.35))).toEqual({ estado: "aceito", prova: "resposta e sala" });
});

test("recusa do portal vem com o motivo", async ({ page }) => {
  await portalDeTeste(page, { modo: "recusa" });
  await entrarNaSala(page, "058/2026");
  const r = await darLance(page, lance(27.39));
  expect(r.estado).toBe("recusado");
  expect(r.estado === "recusado" && r.motivo).toContain("intervalo mínimo");
});

test("portal registra e não responde: a releitura confirma, sem recusa", async ({ page }) => {
  await portalDeTeste(page, { modo: "registra_e_cala" });
  await entrarNaSala(page, "058/2026");
  expect(await darLance(page, lance(27.35), 1500)).toEqual({ estado: "aceito", prova: "releitura da sala" });
});

test("lance perdido no caminho fica sem resposta, nunca recusado", async ({ page }) => {
  await portalDeTeste(page, { modo: "perde" });
  await entrarNaSala(page, "058/2026");
  expect((await darLance(page, lance(27.35), 1500)).estado).toBe("sem_resposta");
});
