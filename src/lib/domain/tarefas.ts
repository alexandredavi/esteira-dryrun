// Regras da lista de hoje (#8). Recebem o `db` por parâmetro; quem chama passa `getDb()` ou o banco de teste.
import { and, asc, eq, isNull, lt, sql } from "drizzle-orm";
import type { Db } from "@/db";
import { tarefas } from "@/db/schema";
import type { Tarefa } from "@/lib/types/tarefa";
import { diaDeHoje } from "./dia";
import {
  ERRO_CORRECAO_VAZIA,
  ERRO_TAREFA_NAO_ENCONTRADA,
  ERRO_TAREFA_VAZIA,
  normalizarTexto,
  type Resultado,
} from "./texto-da-tarefa";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** O valor do cookie `pauta_aparelho` só vale se for um UUID. */
export function ehIdDeAparelho(valor: string | null | undefined): valor is string {
  return typeof valor === "string" && UUID.test(valor);
}

/**
 * Passa as pendentes de dias anteriores para hoje (#16). Um único UPDATE, sem transação e idempotente: duas abas
 * ao mesmo tempo dão o mesmo resultado. `criada_em` não muda, então a ordem se mantém (pendência antes das de
 * hoje). As feitas de dias anteriores ficam com o dia delas e saem da lista.
 */
export async function passarPendenciasParaHoje(db: Db, aparelhoId: string, agora: Date): Promise<void> {
  if (!ehIdDeAparelho(aparelhoId)) throw new Error("Aparelho inválido.");
  const hoje = diaDeHoje(agora);
  await db
    .update(tarefas)
    .set({ dia: hoje })
    .where(and(eq(tarefas.aparelhoId, aparelhoId), lt(tarefas.dia, hoje), isNull(tarefas.feitaEm)));
}

/**
 * Tarefas de hoje do aparelho: as pendentes primeiro, depois as feitas (#14), cada grupo na ordem em que foram
 * anotadas. Antes de ler, as pendentes de dias anteriores passam para hoje (#16). Sem aparelho, `[]` sem tocar no banco.
 */
export async function listarTarefasDeHoje(db: Db, aparelhoId: string | null, agora: Date): Promise<Tarefa[]> {
  if (!ehIdDeAparelho(aparelhoId)) return [];
  await passarPendenciasParaHoje(db, aparelhoId, agora);
  const linhas = await db
    .select({ id: tarefas.id, texto: tarefas.texto, criadaEm: tarefas.criadaEm, feitaEm: tarefas.feitaEm })
    .from(tarefas)
    .where(and(eq(tarefas.aparelhoId, aparelhoId), eq(tarefas.dia, diaDeHoje(agora))))
    .orderBy(sql`${tarefas.feitaEm} is not null`, asc(tarefas.criadaEm), asc(tarefas.id));
  return linhas.map((linha) => ({
    id: linha.id,
    texto: linha.texto,
    criadaEm: linha.criadaEm.toISOString(),
    feitaEm: linha.feitaEm ? linha.feitaEm.toISOString() : null,
  }));
}

type LinhaCriada = { id: string; texto: string; criada_em: string };

/**
 * Grava a tarefa no fim da lista de hoje. Um único comando SQL (sem transação): a CTE cria o aparelho
 * se ele ainda não existe, e a tarefa entra junto. Um cookie que aponta para um aparelho que sumiu se recupera.
 */
export async function anotarTarefa(db: Db, aparelhoId: string, texto: string, agora: Date): Promise<Resultado<Tarefa>> {
  if (!ehIdDeAparelho(aparelhoId)) throw new Error("Aparelho inválido.");
  const normalizado = normalizarTexto(texto);
  if (!normalizado.ok) return normalizado;

  const resultado = await db.execute(sql`
    with a as (
      insert into aparelhos (id) values (${aparelhoId}::uuid) on conflict (id) do nothing
    )
    insert into tarefas (aparelho_id, texto, dia, criada_em)
    values (${aparelhoId}::uuid, ${normalizado.valor}, ${diaDeHoje(agora)}::date, ${agora.toISOString()}::timestamptz)
    returning id::text as id, texto,
      to_char(criada_em at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"') as criada_em
  `);
  const [linha] = (resultado as unknown as { rows: LinhaCriada[] }).rows;
  if (!linha) throw new Error("A tarefa não voltou do banco.");
  return { ok: true, valor: { id: linha.id, texto: linha.texto, criadaEm: linha.criada_em, feitaEm: null } };
}

/**
 * Troca o texto de uma tarefa (#12). Um único UPDATE com `aparelho_id` no WHERE: a posse é checada na própria
 * escrita, sem leitura antes e sem transação. `criada_em` e `dia` não mudam, então a tarefa fica no mesmo lugar.
 */
export async function corrigirTarefa(
  db: Db,
  aparelhoId: string,
  tarefaId: string,
  texto: string,
): Promise<Resultado<Tarefa>> {
  if (!ehIdDeAparelho(aparelhoId)) throw new Error("Aparelho inválido.");
  const normalizado = normalizarTexto(texto);
  if (!normalizado.ok) {
    return normalizado.erro === ERRO_TAREFA_VAZIA ? { ok: false, erro: ERRO_CORRECAO_VAZIA } : normalizado;
  }
  // Id que não é UUID nunca casa com nada (e o Postgres lançaria ao converter).
  if (!ehIdDeAparelho(tarefaId)) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };

  const [linha] = await db
    .update(tarefas)
    .set({ texto: normalizado.valor })
    .where(and(eq(tarefas.id, tarefaId), eq(tarefas.aparelhoId, aparelhoId)))
    .returning({ id: tarefas.id, texto: tarefas.texto, criadaEm: tarefas.criadaEm, feitaEm: tarefas.feitaEm });
  if (!linha) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };
  return { ok: true, valor: paraTarefa(linha) };
}

function paraTarefa(linha: { id: string; texto: string; criadaEm: Date; feitaEm: Date | null }): Tarefa {
  return {
    id: linha.id,
    texto: linha.texto,
    criadaEm: linha.criadaEm.toISOString(),
    feitaEm: linha.feitaEm ? linha.feitaEm.toISOString() : null,
  };
}

/**
 * Marca ou desmarca uma tarefa como feita (#14). Recebe o estado desejado (idempotente) e grava num único UPDATE
 * com `aparelho_id` no WHERE, sem leitura antes e sem transação. Marcar de novo mantém o instante original.
 */
export async function marcarTarefa(
  db: Db,
  aparelhoId: string,
  tarefaId: string,
  feita: boolean,
  agora: Date,
): Promise<Resultado<Tarefa>> {
  if (!ehIdDeAparelho(aparelhoId)) throw new Error("Aparelho inválido.");
  // Id que não é UUID nunca casa com nada (e o Postgres lançaria ao converter).
  if (!ehIdDeAparelho(tarefaId)) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };

  const [linha] = await db
    .update(tarefas)
    .set({ feitaEm: feita ? sql`coalesce(${tarefas.feitaEm}, ${agora.toISOString()}::timestamptz)` : null })
    .where(and(eq(tarefas.id, tarefaId), eq(tarefas.aparelhoId, aparelhoId)))
    .returning({ id: tarefas.id, texto: tarefas.texto, criadaEm: tarefas.criadaEm, feitaEm: tarefas.feitaEm });
  if (!linha) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };
  return { ok: true, valor: paraTarefa(linha) };
}

/**
 * Apaga uma tarefa (#13). Um único DELETE com `aparelho_id` no WHERE: a posse é checada na própria escrita,
 * sem leitura antes e sem transação. Nenhuma linha afetada (inexistente, de outro aparelho, já removida) vira erro.
 */
export async function removerTarefa(db: Db, aparelhoId: string, tarefaId: string): Promise<Resultado<{ id: string }>> {
  if (!ehIdDeAparelho(aparelhoId)) throw new Error("Aparelho inválido.");
  // Id que não é UUID nunca casa com nada (e o Postgres lançaria ao converter).
  if (!ehIdDeAparelho(tarefaId)) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };

  const [linha] = await db
    .delete(tarefas)
    .where(and(eq(tarefas.id, tarefaId), eq(tarefas.aparelhoId, aparelhoId)))
    .returning({ id: tarefas.id });
  if (!linha) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };
  return { ok: true, valor: { id: linha.id } };
}
