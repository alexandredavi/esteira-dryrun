import type { Tarefa } from "@/lib/types/tarefa";

export type Progresso = { feitas: number; total: number };

type Contavel = Pick<Tarefa, "id" | "feitaEm">;

/**
 * Progresso do dia (#15): quantas tarefas da lista estão feitas e quantas há. Pura: a tela chama com a lista que
 * está na tela (já com anotações e remoções otimistas), então o número muda na hora.
 * `ehFeita` deixa a tela informar a marcação otimista; sem ele vale `feitaEm`.
 */
export function contarProgresso<T extends Contavel>(
  tarefas: T[],
  ehFeita: (tarefa: T) => boolean = (tarefa) => tarefa.feitaEm !== null,
): Progresso {
  return { feitas: tarefas.filter(ehFeita).length, total: tarefas.length };
}
