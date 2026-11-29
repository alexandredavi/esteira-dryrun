"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { getDb } from "@/db";
import { anotarTarefa, corrigirTarefa, ehIdDeAparelho, marcarTarefa, removerTarefa } from "@/lib/domain/tarefas";
import { ERRO_TAREFA_NAO_ENCONTRADA } from "@/lib/domain/texto-da-tarefa";
import type { Tarefa } from "@/lib/types/tarefa";
import { COOKIE_DO_APARELHO } from "./aparelho";

const QUATROCENTOS_DIAS = 400 * 24 * 60 * 60;

export type ResultadoDeAnotar = { ok: true; tarefa: Tarefa } | { ok: false; erro: string };

/** Anota uma tarefa na lista de hoje deste aparelho. No primeiro anotar, cria o aparelho e grava o cookie. */
export async function anotar(texto: string): Promise<ResultadoDeAnotar> {
  const cookieStore = await cookies();
  const atual = cookieStore.get(COOKIE_DO_APARELHO)?.value;
  const aparelhoId = ehIdDeAparelho(atual) ? atual : crypto.randomUUID();

  let resultado;
  try {
    resultado = await anotarTarefa(await getDb(), aparelhoId, texto, new Date());
  } catch (erro) {
    // Sem o texto da tarefa no log.
    console.error("Falha ao anotar tarefa:", erro instanceof Error ? erro.message : erro);
    return { ok: false, erro: "Não deu para anotar agora. Tente de novo." };
  }
  if (!resultado.ok) return resultado;

  if (aparelhoId !== atual) {
    cookieStore.set(COOKIE_DO_APARELHO, aparelhoId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: QUATROCENTOS_DIAS,
    });
  }
  refresh();
  return { ok: true, tarefa: resultado.valor };
}

export type ResultadoDeCorrigir = { ok: true; tarefa: Tarefa } | { ok: false; erro: string };

/** Corrige o texto de uma tarefa deste aparelho. Sem cookie válido, não cria aparelho nem cookie. */
export async function corrigir(id: string, texto: string): Promise<ResultadoDeCorrigir> {
  const atual = (await cookies()).get(COOKIE_DO_APARELHO)?.value;
  if (!ehIdDeAparelho(atual)) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };

  let resultado;
  try {
    resultado = await corrigirTarefa(await getDb(), atual, id, texto);
  } catch (erro) {
    // Sem o texto da pessoa no log.
    console.error("Falha ao corrigir tarefa:", erro instanceof Error ? erro.message : erro);
    return { ok: false, erro: "Não deu para salvar a correção. Tente de novo." };
  }
  if (!resultado.ok) return resultado;

  refresh();
  return { ok: true, tarefa: resultado.valor };
}

export type ResultadoDeMarcar = { ok: true; tarefa: Tarefa } | { ok: false; erro: string };

/** Marca ou desmarca uma tarefa deste aparelho. Sem cookie válido, não cria aparelho nem cookie. */
export async function marcar(id: string, feita: boolean): Promise<ResultadoDeMarcar> {
  const atual = (await cookies()).get(COOKIE_DO_APARELHO)?.value;
  if (!ehIdDeAparelho(atual)) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };

  let resultado;
  try {
    resultado = await marcarTarefa(await getDb(), atual, id, feita, new Date());
  } catch (erro) {
    console.error("Falha ao marcar tarefa:", erro instanceof Error ? erro.message : erro);
    return { ok: false, erro: "Não deu para marcar agora. Tente de novo." };
  }
  if (!resultado.ok) return resultado;

  refresh();
  return { ok: true, tarefa: resultado.valor };
}

export type ResultadoDeRemover ={ ok: true } | { ok: false; erro: string };

/** Remove uma tarefa deste aparelho. Sem cookie válido, não cria aparelho nem cookie. */
export async function remover(id: string): Promise<ResultadoDeRemover> {
  const atual = (await cookies()).get(COOKIE_DO_APARELHO)?.value;
  if (!ehIdDeAparelho(atual)) return { ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA };

  let resultado;
  try {
    resultado = await removerTarefa(await getDb(), atual, id);
  } catch (erro) {
    console.error("Falha ao remover tarefa:", erro instanceof Error ? erro.message : erro);
    return { ok: false, erro: "Não deu para remover agora. Tente de novo." };
  }
  if (!resultado.ok) return resultado;

  refresh();
  return { ok: true };
}
