import type { Page } from "@playwright/test";
import { test, expect } from "./support"; // banco zerado antes de cada teste

const TAREFAS = ["Pagar boleto", "Revisar a apresentação", "Mandar o relatório"];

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
}

async function marcar(page: Page, texto: string) {
  const caixa = page.getByRole("checkbox", { name: `Marcar “${texto}” como feita` });
  await caixa.click();
  await expect(caixa).toBeChecked();
}

test("AC-15.1 — Mostra o progresso", async ({ page }) => {
  // Dado que tenho 3 tarefas hoje e 1 está feita
  await anotar(page, TAREFAS);
  await marcar(page, TAREFAS[0]);

  // Quando olho a lista de hoje
  await expect(page.getByLabel("Nova tarefa")).toBeVisible();

  // Então vejo 1 de 3 feitas
  await expect(page.getByText("1 de 3 feitas")).toBeVisible();
});

test("AC-15.2 — Atualiza ao concluir", async ({ page }) => {
  // Dado que vejo 1 de 3 feitas
  await anotar(page, TAREFAS);
  await marcar(page, TAREFAS[0]);
  await expect(page.getByText("1 de 3 feitas")).toBeVisible();

  // Quando marco mais uma tarefa como feita
  await marcar(page, TAREFAS[1]);

  // Então vejo 2 de 3 feitas
  await expect(page.getByText("2 de 3 feitas")).toBeVisible();

  // E desmarcar volta a 1 de 3 feitas
  await page.getByRole("checkbox", { name: `Marcar “${TAREFAS[1]}” como feita` }).click();
  await expect(page.getByText("1 de 3 feitas")).toBeVisible();
});

test("AC-15.3 — Atualiza ao anotar uma tarefa nova", async ({ page }) => {
  // Dado que vejo 2 de 3 feitas
  await anotar(page, TAREFAS);
  await marcar(page, TAREFAS[0]);
  await marcar(page, TAREFAS[1]);
  await expect(page.getByText("2 de 3 feitas")).toBeVisible();

  // Quando anoto uma tarefa nova
  const campo = page.getByLabel("Nova tarefa");
  await campo.fill("Imprimir a lista de exercícios");
  await campo.press("Enter");

  // Então vejo 2 de 4 feitas
  await expect(page.getByText("2 de 4 feitas")).toBeVisible();
});

test("AC-15.4 — Sem tarefas não mostra progresso", async ({ page }) => {
  // Dado que não tenho tarefas hoje
  await page.goto("/");
  await expect(page.getByText("Nada para hoje ainda. Anote a primeira tarefa.")).toBeVisible();

  // Quando olho a lista de hoje
  await expect(page.getByLabel("Nova tarefa")).toBeVisible();

  // Então não vejo o progresso do dia
  await expect(page.getByText(/\d+ de \d+ feitas?/)).toHaveCount(0);

  // E, ao anotar uma tarefa, aparece 0 de 1 feita
  const campo = page.getByLabel("Nova tarefa");
  await campo.fill("Pagar boleto");
  await campo.press("Enter");
  await expect(page.getByText("0 de 1 feita")).toBeVisible();
});
