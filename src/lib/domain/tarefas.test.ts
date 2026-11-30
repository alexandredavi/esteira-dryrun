import { asc, eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { criarDbDeTeste } from "@/db/testing";
import { aparelhos, tarefas } from "@/db/schema";
import {
  anotarTarefa,
  corrigirTarefa,
  listarTarefasDeHoje,
  marcarTarefa,
  passarPendenciasParaHoje,
  removerTarefa,
} from "./tarefas";
import {
  ERRO_CORRECAO_VAZIA,
  ERRO_TAREFA_LONGA,
  ERRO_TAREFA_NAO_ENCONTRADA,
  ERRO_TAREFA_VAZIA,
} from "./texto-da-tarefa";

const APARELHO = "0b0f6c1e-6f1a-4c1a-9d4e-1a2b3c4d5e6f";
const OUTRO_APARELHO = "5a9d2c3b-1e4f-4a6b-8c7d-9e0f1a2b3c4d";
const HOJE = new Date("2026-11-26T15:00:00Z");

describe("listarTarefasDeHoje", () => {
  it("sem aparelho devolve lista vazia", async () => {
    const db = await criarDbDeTeste();
    expect(await listarTarefasDeHoje(db, null, HOJE)).toEqual([]);
  });

  it("aparelho que não existe no banco devolve lista vazia", async () => {
    const db = await criarDbDeTeste();
    expect(await listarTarefasDeHoje(db, APARELHO, HOJE)).toEqual([]);
  });

  it("não mostra tarefa feita ontem", async () => {
    const db = await criarDbDeTeste();
    const ontem = new Date("2026-11-25T15:00:00Z");
    const anotada = await anotarTarefa(db, APARELHO, "Feita ontem", ontem);
    if (!anotada.ok) throw new Error("não anotou");
    await marcarTarefa(db, APARELHO, anotada.valor.id, true, ontem);
    expect(await listarTarefasDeHoje(db, APARELHO, HOJE)).toEqual([]);
  });

  it("traz as pendentes de ontem, na ordem, antes das anotadas hoje", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, APARELHO, "Pagar boleto", new Date("2026-11-25T12:00:00Z"));
    await anotarTarefa(db, APARELHO, "Revisar a apresentação", new Date("2026-11-25T13:00:00Z"));
    await anotarTarefa(db, APARELHO, "Ligar para o contador", new Date("2026-11-26T12:00:00Z"));

    const lista = await listarTarefasDeHoje(db, APARELHO, HOJE);
    expect(lista.map((t) => t.texto)).toEqual(["Pagar boleto", "Revisar a apresentação", "Ligar para o contador"]);
    expect(lista[0].criadaEm).toBe("2026-11-25T12:00:00.000Z");
  });

  it("a pendente de 23h50 aparece na lista de 00h10 do dia seguinte", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, APARELHO, "Pagar boleto", new Date("2026-11-28T02:50:00Z")); // 23h50 de 27/11 em São Paulo
    const lista = await listarTarefasDeHoje(db, APARELHO, new Date("2026-11-28T03:10:00Z")); // 00h10 de 28/11
    expect(lista.map((t) => t.texto)).toEqual(["Pagar boleto"]);
  });

  it("devolve só as tarefas do próprio aparelho, na ordem em que foram anotadas", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, APARELHO, "Primeira", new Date("2026-11-26T12:00:00Z"));
    await anotarTarefa(db, OUTRO_APARELHO, "De outro aparelho", new Date("2026-11-26T12:30:00Z"));
    await anotarTarefa(db, APARELHO, "Segunda", new Date("2026-11-26T13:00:00Z"));

    const lista = await listarTarefasDeHoje(db, APARELHO, HOJE);
    expect(lista.map((t) => t.texto)).toEqual(["Primeira", "Segunda"]);
    expect(lista[0].criadaEm).toBe("2026-11-26T12:00:00.000Z");
  });
});

describe("passarPendenciasParaHoje", () => {
  it("move as pendentes de dias anteriores para hoje, mantendo criada_em", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, APARELHO, "De anteontem", new Date("2026-11-24T12:00:00Z"));
    await anotarTarefa(db, APARELHO, "De ontem", new Date("2026-11-25T12:00:00Z"));

    await passarPendenciasParaHoje(db, APARELHO, HOJE);

    const gravadas = await db.select().from(tarefas).orderBy(asc(tarefas.criadaEm));
    expect(gravadas.map((t) => t.dia)).toEqual(["2026-11-26", "2026-11-26"]);
    expect(gravadas.map((t) => t.criadaEm.toISOString())).toEqual([
      "2026-11-24T12:00:00.000Z",
      "2026-11-25T12:00:00.000Z",
    ]);
  });

  it("não passa a feita de ontem e não mexe na feita hoje", async () => {
    const db = await criarDbDeTeste();
    const ontem = new Date("2026-11-25T12:00:00Z");
    const feitaOntem = await anotarTarefa(db, APARELHO, "Comprar café", ontem);
    const feitaHoje = await anotarTarefa(db, APARELHO, "Pagar boleto", new Date("2026-11-26T12:00:00Z"));
    if (!feitaOntem.ok || !feitaHoje.ok) throw new Error("não anotou");
    await marcarTarefa(db, APARELHO, feitaOntem.valor.id, true, ontem);
    await marcarTarefa(db, APARELHO, feitaHoje.valor.id, true, HOJE);

    await passarPendenciasParaHoje(db, APARELHO, HOJE);

    const [cafe] = await db.select().from(tarefas).where(eq(tarefas.id, feitaOntem.valor.id));
    expect(cafe.dia).toBe("2026-11-25");
    expect((await listarTarefasDeHoje(db, APARELHO, HOJE)).map((t) => t.texto)).toEqual(["Pagar boleto"]);
  });

  it("não move a pendência de outro aparelho", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, OUTRO_APARELHO, "De outro", new Date("2026-11-25T12:00:00Z"));
    await passarPendenciasParaHoje(db, APARELHO, HOJE);
    const [gravada] = await db.select().from(tarefas);
    expect(gravada.dia).toBe("2026-11-25");
  });

  it("é idempotente", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, APARELHO, "De ontem", new Date("2026-11-25T12:00:00Z"));
    await passarPendenciasParaHoje(db, APARELHO, HOJE);
    await passarPendenciasParaHoje(db, APARELHO, HOJE);
    const gravadas = await db.select().from(tarefas);
    expect(gravadas).toHaveLength(1);
    expect(gravadas[0].dia).toBe("2026-11-26");
  });

  it("lança com aparelho inválido", async () => {
    const db = await criarDbDeTeste();
    await expect(passarPendenciasParaHoje(db, "nada", HOJE)).rejects.toThrow("Aparelho inválido.");
  });
});

describe("anotarTarefa", () => {
  it("cria o aparelho e a tarefa de hoje num único comando", async () => {
    const db = await criarDbDeTeste();
    const resultado = await anotarTarefa(db, APARELHO, "  Ligar para o contador ", HOJE);

    expect(resultado).toMatchObject({
      ok: true,
      valor: { texto: "Ligar para o contador", criadaEm: "2026-11-26T15:00:00.000Z" },
    });
    expect(await db.select().from(aparelhos)).toHaveLength(1);
    const [gravada] = await db.select().from(tarefas);
    expect(gravada).toMatchObject({ aparelhoId: APARELHO, texto: "Ligar para o contador", dia: "2026-11-26" });
  });

  it("grava o dia de São Paulo perto da meia-noite", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, APARELHO, "Tarde da noite", new Date("2026-11-27T02:59:00Z"));
    const [gravada] = await db.select().from(tarefas);
    expect(gravada.dia).toBe("2026-11-26");
  });

  it("com aparelho já existente não duplica o aparelho e entra no fim da lista", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, APARELHO, "Primeira", new Date("2026-11-26T12:00:00Z"));
    await anotarTarefa(db, APARELHO, "Ligar para o contador", new Date("2026-11-26T13:00:00Z"));

    expect(await db.select().from(aparelhos)).toHaveLength(1);
    const lista = await listarTarefasDeHoje(db, APARELHO, HOJE);
    expect(lista.at(-1)?.texto).toBe("Ligar para o contador");
  });

  it("anotar em um aparelho novo não altera a lista de outro aparelho", async () => {
    const db = await criarDbDeTeste();
    await anotarTarefa(db, APARELHO, "Do primeiro navegador", HOJE);
    await anotarTarefa(db, OUTRO_APARELHO, "Do outro navegador", HOJE);

    expect(await db.select().from(aparelhos)).toHaveLength(2);
    const lista = await listarTarefasDeHoje(db, APARELHO, HOJE);
    expect(lista.map((t) => t.texto)).toEqual(["Do primeiro navegador"]);
  });

  it("texto vazio não grava nada", async () => {
    const db = await criarDbDeTeste();
    expect(await anotarTarefa(db, APARELHO, "   ", HOJE)).toEqual({ ok: false, erro: ERRO_TAREFA_VAZIA });
    expect(await db.select().from(aparelhos)).toHaveLength(0);
    expect(await db.select().from(tarefas)).toHaveLength(0);
  });

  it("texto com mais de 200 caracteres não grava nada", async () => {
    const db = await criarDbDeTeste();
    expect(await anotarTarefa(db, APARELHO, "a".repeat(201), HOJE)).toEqual({ ok: false, erro: ERRO_TAREFA_LONGA });
    expect(await db.select().from(tarefas)).toHaveLength(0);
  });

  it("recusa um id de aparelho que não é UUID", async () => {
    const db = await criarDbDeTeste();
    await expect(anotarTarefa(db, "nao-e-uuid", "Tarefa", HOJE)).rejects.toThrow("Aparelho inválido.");
  });
});

describe("corrigirTarefa", () => {
  async function anotada(db: Awaited<ReturnType<typeof criarDbDeTeste>>, aparelho: string, texto: string) {
    const r = await anotarTarefa(db, aparelho, texto, new Date("2026-11-26T12:00:00Z"));
    if (!r.ok) throw new Error("preparo falhou");
    return r.valor;
  }

  it("troca o texto e devolve o mesmo id e criadaEm, sem espaços nas pontas", async () => {
    const db = await criarDbDeTeste();
    const original = await anotada(db, APARELHO, "Ligar pro contador");
    const r = await corrigirTarefa(db, APARELHO, original.id, "  Ligar para o contador ");
    expect(r).toEqual({
      ok: true,
      valor: { id: original.id, texto: "Ligar para o contador", criadaEm: original.criadaEm, feitaEm: null },
    });
  });

  it("a tarefa corrigida continua na mesma posição da lista", async () => {
    const db = await criarDbDeTeste();
    const primeira = await anotada(db, APARELHO, "Ligar pro contador");
    await anotarTarefa(db, APARELHO, "Revisar a proposta", new Date("2026-11-26T13:00:00Z"));
    await corrigirTarefa(db, APARELHO, primeira.id, "Ligar para o contador");
    const lista = await listarTarefasDeHoje(db, APARELHO, HOJE);
    expect(lista.map((t) => t.texto)).toEqual(["Ligar para o contador", "Revisar a proposta"]);
  });

  it("texto vazio ou só espaços devolve ERRO_CORRECAO_VAZIA e não altera nada", async () => {
    const db = await criarDbDeTeste();
    const original = await anotada(db, APARELHO, "Ligar para o contador");
    expect(await corrigirTarefa(db, APARELHO, original.id, "")).toEqual({ ok: false, erro: ERRO_CORRECAO_VAZIA });
    expect(await corrigirTarefa(db, APARELHO, original.id, "   ")).toEqual({ ok: false, erro: ERRO_CORRECAO_VAZIA });
    const [gravada] = await db.select().from(tarefas);
    expect(gravada.texto).toBe("Ligar para o contador");
  });

  it("201 caracteres devolve ERRO_TAREFA_LONGA e 200 é aceito", async () => {
    const db = await criarDbDeTeste();
    const original = await anotada(db, APARELHO, "Ligar para o contador");
    expect(await corrigirTarefa(db, APARELHO, original.id, "a".repeat(201))).toEqual({ ok: false, erro: ERRO_TAREFA_LONGA });
    const [intacta] = await db.select().from(tarefas);
    expect(intacta.texto).toBe("Ligar para o contador");
    const r = await corrigirTarefa(db, APARELHO, original.id, "a".repeat(200));
    expect(r.ok).toBe(true);
  });

  it("id inexistente ou que não é UUID devolve ERRO_TAREFA_NAO_ENCONTRADA", async () => {
    const db = await criarDbDeTeste();
    await anotada(db, APARELHO, "Tarefa");
    const esperado = { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };
    expect(await corrigirTarefa(db, APARELHO, "9b1c3d4e-2f5a-4b6c-8d7e-0a1b2c3d4e5f", "Novo")).toEqual(esperado);
    expect(await corrigirTarefa(db, APARELHO, "nao-e-uuid", "Novo")).toEqual(esperado);
  });

  it("não altera a tarefa de outro aparelho", async () => {
    const db = await criarDbDeTeste();
    const doOutro = await anotada(db, OUTRO_APARELHO, "Do outro aparelho");
    const r = await corrigirTarefa(db, APARELHO, doOutro.id, "Invadida");
    expect(r).toEqual({ ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA });
    const [gravada] = await db.select().from(tarefas);
    expect(gravada.texto).toBe("Do outro aparelho");
  });

  it("recusa um id de aparelho que não é UUID", async () => {
    const db = await criarDbDeTeste();
    await expect(corrigirTarefa(db, "nao-e-uuid", "9b1c3d4e-2f5a-4b6c-8d7e-0a1b2c3d4e5f", "Novo")).rejects.toThrow(
      "Aparelho inválido.",
    );
  });
});

describe("removerTarefa", () => {
  async function anotada(db: Awaited<ReturnType<typeof criarDbDeTeste>>, aparelho: string, texto: string, hora: string) {
    const r = await anotarTarefa(db, aparelho, texto, new Date(`2026-11-26T${hora}Z`));
    if (!r.ok) throw new Error("preparo falhou");
    return r.valor;
  }

  it("apaga a tarefa, devolve o id e mantém a ordem das outras", async () => {
    const db = await criarDbDeTeste();
    await anotada(db, APARELHO, "Mandar o relatório", "12:00:00");
    const cafe = await anotada(db, APARELHO, "Comprar café", "12:30:00");
    await anotada(db, APARELHO, "Remarcar o dentista", "13:00:00");

    expect(await removerTarefa(db, APARELHO, cafe.id)).toEqual({ ok: true, valor: { id: cafe.id } });
    const lista = await listarTarefasDeHoje(db, APARELHO, HOJE);
    expect(lista.map((t) => t.texto)).toEqual(["Mandar o relatório", "Remarcar o dentista"]);
  });

  it("depois de apagar a única tarefa, a lista de hoje volta vazia", async () => {
    const db = await criarDbDeTeste();
    const cafe = await anotada(db, APARELHO, "Comprar café", "12:00:00");
    await removerTarefa(db, APARELHO, cafe.id);
    expect(await listarTarefasDeHoje(db, APARELHO, HOJE)).toEqual([]);
  });

  it("id inexistente, que não é UUID ou já removido devolve ERRO_TAREFA_NAO_ENCONTRADA", async () => {
    const db = await criarDbDeTeste();
    const cafe = await anotada(db, APARELHO, "Comprar café", "12:00:00");
    const esperado = { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };
    expect(await removerTarefa(db, APARELHO, "9b1c3d4e-2f5a-4b6c-8d7e-0a1b2c3d4e5f")).toEqual(esperado);
    expect(await removerTarefa(db, APARELHO, "nao-e-uuid")).toEqual(esperado);
    await removerTarefa(db, APARELHO, cafe.id);
    expect(await removerTarefa(db, APARELHO, cafe.id)).toEqual(esperado);
  });

  it("não apaga a tarefa de outro aparelho", async () => {
    const db = await criarDbDeTeste();
    const doOutro = await anotada(db, OUTRO_APARELHO, "Do outro aparelho", "12:00:00");
    expect(await removerTarefa(db, APARELHO, doOutro.id)).toEqual({ ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA });
    expect(await db.select().from(tarefas)).toHaveLength(1);
  });

  it("recusa um id de aparelho que não é UUID", async () => {
    const db = await criarDbDeTeste();
    await expect(removerTarefa(db, "nao-e-uuid", "9b1c3d4e-2f5a-4b6c-8d7e-0a1b2c3d4e5f")).rejects.toThrow(
      "Aparelho inválido.",
    );
  });
});

describe("marcarTarefa", () => {
  const AGORA = new Date("2026-11-26T16:00:00Z");
  const DEPOIS = new Date("2026-11-26T17:00:00Z");
  const INEXISTENTE = "9b1c3d4e-2f5a-4b6c-8d7e-0a1b2c3d4e5f";

  async function tresTarefas() {
    const db = await criarDbDeTeste();
    const a = await anotarTarefa(db, APARELHO, "Pagar boleto", new Date("2026-11-26T12:00:00Z"));
    const b = await anotarTarefa(db, APARELHO, "Revisar a apresentação", new Date("2026-11-26T13:00:00Z"));
    const c = await anotarTarefa(db, APARELHO, "Ligar para a farmácia", new Date("2026-11-26T14:00:00Z"));
    if (!a.ok || !b.ok || !c.ok) throw new Error("preparo falhou");
    return { db, a: a.valor, b: b.valor, c: c.valor };
  }

  it("grava feitaEm e devolve a tarefa com o mesmo texto e criadaEm", async () => {
    const { db, a } = await tresTarefas();
    const r = await marcarTarefa(db, APARELHO, a.id, true, AGORA);
    expect(r).toEqual({
      ok: true,
      valor: { id: a.id, texto: "Pagar boleto", criadaEm: a.criadaEm, feitaEm: "2026-11-26T16:00:00.000Z" },
    });
  });

  it("marcar de novo mantém o instante original", async () => {
    const { db, a } = await tresTarefas();
    await marcarTarefa(db, APARELHO, a.id, true, AGORA);
    const r = await marcarTarefa(db, APARELHO, a.id, true, DEPOIS);
    expect(r).toMatchObject({ ok: true, valor: { feitaEm: "2026-11-26T16:00:00.000Z" } });
  });

  it("as feitas vêm depois das pendentes, cada grupo por criadaEm", async () => {
    const { db, a, b, c } = await tresTarefas();
    await marcarTarefa(db, APARELHO, a.id, true, AGORA);
    await marcarTarefa(db, APARELHO, b.id, true, DEPOIS);
    const lista = await listarTarefasDeHoje(db, APARELHO, HOJE);
    expect(lista.map((t) => t.texto)).toEqual([c.texto, a.texto, b.texto]);
  });

  it("desmarcar zera feitaEm e a tarefa volta ao lugar por criadaEm", async () => {
    const { db, a, b, c } = await tresTarefas();
    await marcarTarefa(db, APARELHO, a.id, true, AGORA);
    const r = await marcarTarefa(db, APARELHO, a.id, false, DEPOIS);
    expect(r).toMatchObject({ ok: true, valor: { feitaEm: null } });
    const lista = await listarTarefasDeHoje(db, APARELHO, HOJE);
    expect(lista.map((t) => t.texto)).toEqual([a.texto, b.texto, c.texto]);
  });

  it("id inexistente, que não é UUID ou removido devolve erro sem lançar", async () => {
    const { db, a } = await tresTarefas();
    const esperado = { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };
    expect(await marcarTarefa(db, APARELHO, INEXISTENTE, true, AGORA)).toEqual(esperado);
    expect(await marcarTarefa(db, APARELHO, "nao-e-uuid", true, AGORA)).toEqual(esperado);
    await removerTarefa(db, APARELHO, a.id);
    expect(await marcarTarefa(db, APARELHO, a.id, true, AGORA)).toEqual(esperado);
  });

  it("tarefa de outro aparelho não é alterada", async () => {
    const { db } = await tresTarefas();
    const doOutro = await anotarTarefa(db, OUTRO_APARELHO, "Do outro", new Date("2026-11-26T12:00:00Z"));
    if (!doOutro.ok) throw new Error("preparo falhou");
    const r = await marcarTarefa(db, APARELHO, doOutro.valor.id, true, AGORA);
    expect(r).toEqual({ ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA });
    const [linha] = await db.select().from(tarefas).where(eq(tarefas.id, doOutro.valor.id));
    expect(linha.feitaEm).toBeNull();
  });

  it("aparelho inválido lança", async () => {
    const { db, a } = await tresTarefas();
    await expect(marcarTarefa(db, "nao-e-uuid", a.id, true, AGORA)).rejects.toThrow("Aparelho inválido.");
  });

  it("corrigir uma tarefa feita não zera feitaEm", async () => {
    const { db, a } = await tresTarefas();
    await marcarTarefa(db, APARELHO, a.id, true, AGORA);
    const r = await corrigirTarefa(db, APARELHO, a.id, "Pagar o boleto da luz");
    expect(r).toMatchObject({ ok: true, valor: { texto: "Pagar o boleto da luz", feitaEm: "2026-11-26T16:00:00.000Z" } });
  });
});
