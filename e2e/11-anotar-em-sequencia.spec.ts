import { test, expect } from "./support"; // banco zerado antes de cada teste

const VAZIO = "Nada para hoje ainda. Anote a primeira tarefa.";

// O aviso do campo é um <p role="alert">; o Next tem outro role="alert" (anunciador de rotas).
const AVISO = "p[role='alert']";

test("AC-11.1 — O campo fica pronto para a próxima tarefa", async ({ page }) => {
  // Dado que estou na lista de hoje
  await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");
  const lista = page.getByRole("list", { name: "Tarefas de hoje" });

  // Quando anoto Responder e-mail do cliente
  await campo.fill("Responder e-mail do cliente");
  await page.getByRole("button", { name: "Anotar" }).click();

  // Então o campo fica vazio e com o foco
  await expect(campo).toHaveValue("");
  await expect(campo).toBeFocused();

  // E consigo anotar a próxima tarefa em seguida
  await page.keyboard.type("Revisar a apresentação");
  await page.keyboard.press("Enter");
  await expect(lista.getByRole("listitem")).toHaveText(["Responder e-mail do cliente", "Revisar a apresentação"]);
});

test("AC-11.2 — Novas tarefas entram no fim da lista", async ({ page }) => {
  // Dado que tenho a tarefa Responder e-mail do cliente
  await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");
  const itens = page.getByRole("list", { name: "Tarefas de hoje" }).getByRole("listitem");
  await campo.fill("Responder e-mail do cliente");
  await campo.press("Enter");
  await expect(itens).toHaveText(["Responder e-mail do cliente"]);

  // Quando anoto Revisar a apresentação
  await campo.fill("Revisar a apresentação");
  await campo.press("Enter");

  // Então Revisar a apresentação aparece depois de Responder e-mail do cliente
  await expect(itens).toHaveText(["Responder e-mail do cliente", "Revisar a apresentação"]);
  await page.reload();
  await expect(itens).toHaveText(["Responder e-mail do cliente", "Revisar a apresentação"]);
});

test("AC-11.3 — Texto vazio não cria tarefa", async ({ page }) => {
  // Dado que estou na lista de hoje
  await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");

  // Quando confirmo o campo só com espaços
  await campo.fill("     ");
  await campo.press("Enter");

  // Então nenhuma tarefa é criada
  await expect(campo).toHaveValue("");
  await expect(page.getByText(VAZIO)).toBeVisible();
  await expect(page.locator(AVISO)).toHaveCount(0);
  await expect(page.getByRole("list", { name: "Tarefas de hoje" })).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(VAZIO)).toBeVisible();
  await expect(page.getByRole("list", { name: "Tarefas de hoje" })).toHaveCount(0);
});

test("AC-11.4 — Espaços nas pontas são removidos", async ({ page }) => {
  // Dado que estou na lista de hoje
  await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");
  const itens = page.getByRole("list", { name: "Tarefas de hoje" }).getByRole("listitem");

  // Quando anoto o texto com espaços antes e depois de Pagar boleto
  await campo.fill("   Pagar boleto   ");
  await campo.press("Enter");

  // Então vejo a tarefa Pagar boleto sem os espaços nas pontas
  await expect(itens).toHaveCount(1);
  await expect(itens.first()).toHaveText("Pagar boleto");
  await page.reload();
  await expect(itens).toHaveCount(1);
  await expect(itens.first()).toHaveText("Pagar boleto");
});

test("AC-11.5 — Texto acima de 200 caracteres não é aceito", async ({ page }) => {
  // Dado que estou na lista de hoje
  await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");
  const longo = "a".repeat(201);

  // Quando tento anotar uma tarefa com 201 caracteres
  await campo.fill(longo);
  await campo.press("Enter");

  // Então a tarefa não é criada
  await expect(page.getByText(VAZIO)).toBeVisible();
  await expect(page.getByRole("list", { name: "Tarefas de hoje" })).toHaveCount(0);
  await expect(campo).toHaveValue(longo);

  // E vejo que o limite é de 200 caracteres
  await expect(page.locator(AVISO)).toHaveText("A tarefa pode ter até 200 caracteres.");
  await page.reload();
  await expect(page.getByText(VAZIO)).toBeVisible();
});

test("anotar com a conexão caída não derruba a lista", async ({ page }) => {
  await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");
  const itens = page.getByRole("list", { name: "Tarefas de hoje" }).getByRole("listitem");
  await campo.fill("Responder e-mail do cliente");
  await campo.press("Enter");
  await expect(itens).toHaveText(["Responder e-mail do cliente"]);

  await page.route("**/*", (rota) => (rota.request().method() === "POST" ? rota.abort() : rota.continue()));
  await campo.fill("Pagar boleto");
  await campo.press("Enter");

  await expect(page.locator(AVISO)).toHaveText("Não deu para anotar agora. Confira a conexão e tente de novo.");
  await expect(campo).toHaveValue("Pagar boleto");
  await expect(itens).toHaveText(["Responder e-mail do cliente"]);
});
