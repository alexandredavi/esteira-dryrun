import type { Page } from "@playwright/test";
import { test, expect } from "./support"; // banco zerado antes de cada teste

// O servidor usa a hora real e o `page.clock` não vira o dia nele: a virada de verdade
// (ontem → hoje, 23h50 → 00h10) é provada nos testes de unidade (Plano de testes da spec).

/** Data esperada no cabeçalho, em America/Sao_Paulo (fonte de "hoje" do Pauta). */
function dataDeHojeEsperada(): string {
  const texto = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    weekday: "long",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date());
  return texto.charAt(0).toLocaleUpperCase("pt-BR") + texto.slice(1);
}

const lista = (page: Page) => page.getByRole("list", { name: "Tarefas de hoje" }).getByRole("listitem");

async function anotar(page: Page, textos: string[], jaTem = 0) {
  if (jaTem === 0) await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");
  const itens = lista(page);
  for (const [i, texto] of textos.entries()) {
    await campo.fill(texto);
    await campo.press("Enter");
    await expect(itens).toHaveCount(jaTem + i + 1);
  }
}

const caixa = (page: Page, texto: string) => page.getByRole("checkbox", { name: `Marcar “${texto}” como feita` });

test("AC-16.1 — Pendências de ontem aparecem hoje", async ({ page }) => {
  // Dado que deixei pendentes Pagar boleto e Revisar a apresentação, nessa ordem
  await anotar(page, ["Pagar boleto", "Revisar a apresentação"]);

  // Quando abro o Pauta
  await page.reload();
  await expect(page.getByLabel("Nova tarefa")).toBeVisible();

  // Então vejo Pagar boleto e Revisar a apresentação na lista de hoje, nessa ordem
  await expect(lista(page)).toHaveText(["Pagar boleto", "Revisar a apresentação"]);
});

test("AC-16.2 — Pendências vêm antes das tarefas de hoje", async ({ page }) => {
  // Dado que a pendência Pagar boleto está na lista
  await anotar(page, ["Pagar boleto"]);
  await page.reload();
  await expect(lista(page)).toHaveText(["Pagar boleto"]);

  // Quando anoto Ligar para o contador hoje
  await anotar(page, ["Ligar para o contador"], 1);

  // Então Pagar boleto aparece antes de Ligar para o contador
  await expect(lista(page)).toHaveText(["Pagar boleto", "Ligar para o contador"]);
});

test("AC-16.3 — Tarefas feitas ontem saem da lista", async ({ page }) => {
  // Dado que marquei Comprar café como feita
  await anotar(page, ["Comprar café", "Pagar boleto"]);
  await caixa(page, "Comprar café").click();
  await expect(caixa(page, "Comprar café")).toBeChecked();

  // Quando abro o Pauta
  await page.reload();
  await expect(page.getByLabel("Nova tarefa")).toBeVisible();

  // Então a feita no mesmo dia não some (só as de dias anteriores saem), e a pendente segue na lista
  await expect(lista(page)).toHaveText(["Pagar boleto", "Comprar café"]);
  await expect(caixa(page, "Comprar café")).toBeChecked();
  await expect(caixa(page, "Pagar boleto")).not.toBeChecked();
});

test("AC-16.4 — O dia vira à meia-noite", async ({ page }) => {
  // Dado que deixei Pagar boleto pendente
  await anotar(page, ["Pagar boleto"]);

  // Quando abro o Pauta
  await page.reload();

  // Então vejo a data do dia
  await expect(page.getByText(dataDeHojeEsperada(), { exact: true })).toBeVisible();

  // E vejo Pagar boleto na lista de hoje
  await expect(lista(page)).toHaveText(["Pagar boleto"]);
});
