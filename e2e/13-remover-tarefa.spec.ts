import type { Page } from "@playwright/test";
import { test, expect } from "./support"; // banco zerado antes de cada teste

const PRAZO_MS = 5000;

async function anotar(page: Page, textos: string[]) {
  await page.clock.install(); // o prazo do desfazer é um setTimeout do navegador
  await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");
  const itens = page.getByRole("list", { name: "Tarefas de hoje" }).getByRole("listitem");
  for (const [i, texto] of textos.entries()) {
    await campo.fill(texto);
    await campo.press("Enter");
    await expect(itens).toHaveCount(i + 1);
  }
  await expect(itens).toHaveText(textos);
  return itens;
}

test("AC-13.1 — Remove uma tarefa", async ({ page }) => {
  // Dado que tenho a tarefa Comprar café
  const itens = await anotar(page, ["Comprar café"]);

  // Quando removo Comprar café
  await page.getByRole("button", { name: "Remover “Comprar café”" }).click();

  // Então Comprar café some da lista de hoje
  await expect(itens).toHaveCount(0);

  // E vejo a opção de desfazer
  await expect(page.getByText("“Comprar café” saiu da lista.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeVisible();
});

test("AC-13.2 — Desfaz a remoção", async ({ page }) => {
  // Dado que acabei de remover a tarefa Comprar café
  const ordem = ["Mandar o relatório", "Comprar café", "Remarcar o dentista"];
  const itens = await anotar(page, ordem);
  await page.getByRole("button", { name: "Remover “Comprar café”" }).click();
  await expect(itens).toHaveText(["Mandar o relatório", "Remarcar o dentista"]);

  // Quando escolho desfazer
  await page.getByRole("button", { name: "Desfazer" }).click();

  // Então Comprar café volta para o mesmo lugar da lista
  await expect(itens).toHaveText(ordem);

  // E o desfazer cancelou o prazo: nada foi apagado
  await page.clock.fastForward(PRAZO_MS + 1000);
  await page.reload();
  await expect(itens).toHaveText(ordem);
});

test("AC-13.3 — Remoção vira definitiva depois do prazo", async ({ page }) => {
  // Dado que removi a tarefa Comprar café
  const itens = await anotar(page, ["Comprar café"]);
  await page.getByRole("button", { name: "Remover “Comprar café”" }).click();
  await expect(page.getByRole("button", { name: "Desfazer" })).toBeVisible();

  // Quando o prazo para desfazer termina
  await page.clock.fastForward(PRAZO_MS);

  // Então a opção de desfazer some
  await expect(page.getByRole("button", { name: "Desfazer" })).toHaveCount(0);

  // E Comprar café não aparece ao abrir o Pauta de novo
  await page.reload();
  await expect(page.getByLabel("Nova tarefa")).toBeVisible();
  await expect(itens).toHaveCount(0);
  await expect(page.getByText("Comprar café")).toHaveCount(0);
});

test("AC-13.4 — Remover a última tarefa volta ao estado vazio", async ({ page }) => {
  // Dado que Comprar café é a única tarefa de hoje
  await anotar(page, ["Comprar café"]);

  // Quando removo Comprar café
  await page.getByRole("button", { name: "Remover “Comprar café”" }).click();

  // Então vejo o campo para anotar e a frase de orientação da lista vazia
  const campo = page.getByLabel("Nova tarefa");
  await expect(campo).toBeVisible();
  await expect(page.getByText("Nada para hoje ainda. Anote a primeira tarefa.")).toBeVisible();
  await expect(campo).toBeFocused();
});

test("remover com a conexão caída devolve a tarefa à lista", async ({ page }) => {
  const ordem = ["Mandar o relatório", "Comprar café", "Remarcar o dentista"];
  const itens = await anotar(page, ordem);
  await page.route("**/*", (rota) => (rota.request().method() === "POST" ? rota.abort() : rota.continue()));

  await page.getByRole("button", { name: "Remover “Comprar café”" }).click();
  await expect(itens).toHaveText(["Mandar o relatório", "Remarcar o dentista"]);
  await page.clock.fastForward(PRAZO_MS);

  const aviso = page.getByRole("alert").filter({ hasText: "Não deu para remover “Comprar café”" });
  await expect(aviso).toBeVisible();
  await expect(itens).toHaveCount(3);
  await expect(itens.nth(0)).toHaveText("Mandar o relatório");
  await expect(itens.nth(1)).toContainText("Comprar café");
  await expect(itens.nth(1)).toContainText(await aviso.innerText());
  await expect(itens.nth(2)).toHaveText("Remarcar o dentista");
});
