import type { Page } from "@playwright/test";
import { test, expect } from "./support"; // banco zerado antes de cada teste

async function anotar(page: Page, textos: string[]) {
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

const caixa = (page: Page, texto: string) => page.getByRole("checkbox", { name: `Marcar “${texto}” como feita` });

test("AC-14.1 — Marca uma tarefa como feita", async ({ page }) => {
  // Dado que tenho as tarefas pendentes Pagar boleto e Revisar a apresentação
  const itens = await anotar(page, ["Pagar boleto", "Revisar a apresentação"]);

  // Quando marco Pagar boleto como feita
  await caixa(page, "Pagar boleto").click();

  // Então Pagar boleto aparece abaixo das pendentes, atenuada
  await expect(itens).toHaveText(["Revisar a apresentação", "Pagar boleto"]);
  await expect(caixa(page, "Pagar boleto")).toBeChecked();
  await expect(itens.nth(1).getByText("Pagar boleto")).toHaveClass(/text-muted-foreground/);

  // E Revisar a apresentação continua no topo da lista
  await expect(itens.nth(0)).toHaveText("Revisar a apresentação");
  await expect(caixa(page, "Revisar a apresentação")).not.toBeChecked();
});

test("AC-14.2 — Desmarca uma tarefa feita", async ({ page }) => {
  // Dado que Pagar boleto está feita
  const itens = await anotar(page, ["Pagar boleto", "Revisar a apresentação"]);
  await caixa(page, "Pagar boleto").click();
  await expect(itens).toHaveText(["Revisar a apresentação", "Pagar boleto"]);
  await expect(caixa(page, "Pagar boleto")).toBeChecked();

  // Quando desmarco Pagar boleto
  await caixa(page, "Pagar boleto").click();

  // Então Pagar boleto volta para as pendentes
  await expect(itens).toHaveText(["Pagar boleto", "Revisar a apresentação"]);
  await expect(caixa(page, "Pagar boleto")).not.toBeChecked();
});

test("AC-14.3 — Concluir não gera distração", async ({ page }) => {
  // Dado que tenho a tarefa pendente Pagar boleto
  await anotar(page, ["Pagar boleto"]);
  // A linha de progresso (#15) muda de propósito ao marcar, então a comparação é só da lista de tarefas.
  const lista = page.getByRole("list", { name: "Tarefas de hoje" });
  const antes = await lista.innerText();

  // Quando marco Pagar boleto como feita
  await caixa(page, "Pagar boleto").click();
  await expect(caixa(page, "Pagar boleto")).toBeChecked();

  // Então não ouço som
  await expect(page.locator("audio, video")).toHaveCount(0);

  // E não vejo pontos, conquistas nem animação longa
  await expect(page.getByRole("status")).toHaveCount(0);
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(0);
  expect(await lista.innerText()).toBe(antes);
  expect(await page.locator("body").innerText()).not.toMatch(/ponto|conquista|parab[eé]ns/i);
  await expect(page.getByText("Pagar boleto")).toHaveCSS("animation-name", "none");
});

test("AC-14.4 — Conclusão continua ao voltar", async ({ page }) => {
  // Dado que marquei Pagar boleto como feita hoje
  const itens = await anotar(page, ["Pagar boleto", "Revisar a apresentação"]);
  await caixa(page, "Pagar boleto").click();
  await expect(itens).toHaveText(["Revisar a apresentação", "Pagar boleto"]);
  await expect(caixa(page, "Pagar boleto")).toBeChecked();

  // Quando fecho e abro o Pauta de novo no mesmo dia
  await page.reload();
  await expect(page.getByLabel("Nova tarefa")).toBeVisible();

  // Então Pagar boleto continua feita
  await expect(itens).toHaveText(["Revisar a apresentação", "Pagar boleto"]);
  await expect(caixa(page, "Pagar boleto")).toBeChecked();
  await expect(caixa(page, "Revisar a apresentação")).not.toBeChecked();
});

test("marcar com a conexão caída devolve a tarefa ao lugar", async ({ page }) => {
  const itens = await anotar(page, ["Pagar boleto", "Revisar a apresentação"]);
  await page.route("**/*", (rota) => (rota.request().method() === "POST" ? rota.abort() : rota.continue()));

  await caixa(page, "Pagar boleto").click();

  const aviso = page.getByRole("alert").filter({ hasText: "Não deu para marcar “Pagar boleto” como feita. Tente de novo." });
  await expect(aviso).toBeVisible();
  await expect(itens.nth(0)).toContainText("Pagar boleto");
  await expect(itens.nth(1)).toHaveText("Revisar a apresentação");
  await expect(caixa(page, "Pagar boleto")).not.toBeChecked();
});
