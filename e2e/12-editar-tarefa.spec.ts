import type { Page } from "@playwright/test";
import { test, expect } from "./support"; // banco zerado antes de cada teste

const AVISO = "p[role='alert']";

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

test("AC-12.1 — Corrige o texto", async ({ page }) => {
  // Dado que tenho a tarefa Ligar pro contador
  const itens = await anotar(page, ["Ligar pro contador", "Revisar a proposta"]);

  // Quando altero o texto para Ligar para o contador e confirmo
  await page.getByRole("button", { name: "Corrigir “Ligar pro contador”" }).click();
  const campo = page.getByLabel("Corrigir a tarefa “Ligar pro contador”");
  await campo.fill("Ligar para o contador");
  await campo.press("Enter");

  // Então vejo Ligar para o contador no mesmo lugar da lista
  await expect(itens).toHaveText(["Ligar para o contador", "Revisar a proposta"]);
  await page.reload();
  await expect(itens).toHaveText(["Ligar para o contador", "Revisar a proposta"]);
});

test("AC-12.2 — Cancela a edição", async ({ page }) => {
  // Dado que estou editando a tarefa Ligar para o contador
  const itens = await anotar(page, ["Ligar para o contador"]);
  await page.getByRole("button", { name: "Corrigir “Ligar para o contador”" }).click();
  const campo = page.getByLabel("Corrigir a tarefa “Ligar para o contador”");
  await expect(campo).toBeVisible();

  // Quando cancelo a edição
  await campo.fill("Outro texto");
  await page.getByRole("button", { name: "Cancelar" }).click();

  // Então a tarefa continua com o texto Ligar para o contador
  await expect(itens).toHaveText(["Ligar para o contador"]);

  // E o mesmo vale ao cancelar com Esc
  await page.getByRole("button", { name: "Corrigir “Ligar para o contador”" }).click();
  await campo.fill("Mais outro texto");
  await campo.press("Escape");
  await expect(itens).toHaveText(["Ligar para o contador"]);
  await page.reload();
  await expect(itens).toHaveText(["Ligar para o contador"]);
});

test("AC-12.3 — Não aceita texto vazio", async ({ page }) => {
  // Dado que estou editando a tarefa Ligar para o contador
  const itens = await anotar(page, ["Ligar para o contador"]);
  await page.getByRole("button", { name: "Corrigir “Ligar para o contador”" }).click();
  const campo = page.getByLabel("Corrigir a tarefa “Ligar para o contador”");
  await expect(campo).toBeVisible();

  // Quando apago todo o texto e confirmo
  await campo.fill("");
  await campo.press("Enter");

  // Então a tarefa continua com o texto Ligar para o contador
  await expect(page.locator(AVISO)).toHaveText("Escreva o novo texto ou cancele.");
  await expect(campo).toBeVisible();

  // E só espaços também conta como vazio
  await campo.fill("   ");
  await campo.press("Enter");
  await expect(page.locator(AVISO)).toHaveText("Escreva o novo texto ou cancele.");
  await expect(campo).toBeVisible();

  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(itens).toHaveText(["Ligar para o contador"]);
  await page.reload();
  await expect(itens).toHaveText(["Ligar para o contador"]);
});

test("corrigir com a conexão caída não derruba a lista", async ({ page }) => {
  const itens = await anotar(page, ["Ligar pro contador"]);
  await page.route("**/*", (rota) => (rota.request().method() === "POST" ? rota.abort() : rota.continue()));

  await page.getByRole("button", { name: "Corrigir “Ligar pro contador”" }).click();
  const campo = page.getByLabel("Corrigir a tarefa “Ligar pro contador”");
  await campo.fill("Ligar para o contador");
  await campo.press("Enter");

  await expect(page.locator(AVISO)).toBeVisible();
  await expect(page.getByLabel("Corrigir a tarefa “Ligar pro contador”")).toHaveValue("Ligar para o contador");
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(itens).toHaveText(["Ligar pro contador"]);
});
