// Regra pura do texto da tarefa (CAP-2). Sem Drizzle nem banco: o servidor e a tela usam a mesma regra.

export const TAMANHO_MAXIMO_DA_TAREFA = 200;

export const ERRO_TAREFA_VAZIA = "Escreva a tarefa antes de anotar.";
export const ERRO_TAREFA_LONGA = `A tarefa pode ter até ${TAMANHO_MAXIMO_DA_TAREFA} caracteres.`;

/** AC-12.3: confirmar a correção sem texto não apaga a tarefa. A mensagem diz o que fazer. */
export const ERRO_CORRECAO_VAZIA = "Escreva o novo texto ou cancele.";
export const ERRO_TAREFA_NAO_ENCONTRADA = "Não encontramos essa tarefa.";

export type Resultado<T> = { ok: true; valor: T } | { ok: false; erro: string };

/** Tira os espaços das pontas e aplica o tamanho de 1 a 200 caracteres. */
export function normalizarTexto(texto: string): Resultado<string> {
  const limpo = texto.trim();
  if (limpo.length === 0) return { ok: false, erro: ERRO_TAREFA_VAZIA };
  if (limpo.length > TAMANHO_MAXIMO_DA_TAREFA) return { ok: false, erro: ERRO_TAREFA_LONGA };
  return { ok: true, valor: limpo };
}
