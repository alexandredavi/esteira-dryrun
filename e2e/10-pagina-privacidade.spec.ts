import { test, expect } from "./support"; // banco zerado antes de cada teste

test("AC-10.1 — Acessa a privacidade a partir da lista", async ({ page }) => {
  // Dado que estou na lista de hoje
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Hoje" })).toBeVisible();

  // Quando abro o link de privacidade
  await page
    .getByRole("note", { name: "Sua lista fica neste aparelho" })
    .getByRole("link", { name: "Como o Pauta trata seus dados" })
    .click();

  // Então vejo a página de privacidade em PT-BR
  await expect(page).toHaveURL(/\/privacidade$/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacidade" })).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR");

  // E consigo voltar para a lista de hoje
  await page.getByRole("link", { name: "Voltar para hoje" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Hoje" })).toBeVisible();

  // (mesmo caminho pela navegação principal)
  const navegacao = page.getByRole("navigation", { name: "Principal" });
  await navegacao.getByRole("link", { name: "Privacidade" }).click();
  await expect(page).toHaveURL(/\/privacidade$/);
  await expect(page.getByRole("heading", { level: 1, name: "Privacidade" })).toBeVisible();
  await navegacao.getByRole("link", { name: "Hoje" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Hoje" })).toBeVisible();
});

test("AC-10.2 — Página explica o que é e o que não é coletado", async ({ page, context }) => {
  // Dado que estou na página de privacidade
  await page.goto("/privacidade");
  await expect(page.getByRole("heading", { level: 1, name: "Privacidade" })).toBeVisible();

  // Quando leio o conteúdo
  const naoPede = page.getByRole("region", { name: "O que o Pauta não pede" });
  const conta = page.getByRole("region", { name: "O que o Pauta conta" });

  // Então vejo que nenhum dado pessoal é pedido nem coletado
  await expect(naoPede.getByText("Nenhum dado pessoal é pedido nem coletado")).toBeVisible();

  // E vejo que o texto das tarefas não é usado em métricas
  await expect(conta.getByText("O texto das tarefas nunca entra nessas contagens")).toBeVisible();

  // E vejo que as métricas usam só eventos anônimos por aparelho
  await expect(conta.getByText("eventos anônimos por aparelho")).toBeVisible();
  await expect(conta.getByText("Primeiro acesso", { exact: true })).toBeVisible();
  await expect(conta.getByText("Tarefa criada", { exact: true })).toBeVisible();
  await expect(conta.getByText("Tarefa concluída", { exact: true })).toBeVisible();

  // (a página diz a verdade: anotar uma tarefa gera só o cookie do próprio app)
  await page.goto("/");
  const campo = page.getByLabel("Nova tarefa");
  await campo.fill("Renovar a CNH");
  await campo.press("Enter");
  await expect(
    page.getByRole("list", { name: "Tarefas de hoje" }).getByRole("listitem").filter({ hasText: "Renovar a CNH" }),
  ).toBeVisible();
  await expect.poll(async () => (await context.cookies()).map((c) => c.name)).toEqual(["pauta_aparelho"]);
});
