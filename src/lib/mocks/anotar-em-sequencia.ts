import type { Tarefa } from "@/lib/types/tarefa";

/**
 * Protótipo da #11 (anotar várias tarefas em sequência).
 * Sem `?estado=` (ou `padrao`), a página usa os dados reais do aparelho (#8) e a action `anotar`.
 * Nos outros estados, a lista roda em memória, sem tocar no banco.
 * O /esteira:dev troca este arquivo pelo que a spec técnica decidir.
 */
export const ESTADOS_DE_PREVIEW = ["padrao", "vazio", "carregando", "erro"] as const;
export type EstadoDePreview = (typeof ESTADOS_DE_PREVIEW)[number];

export function lerEstadoDePreview(valor: string | string[] | undefined): EstadoDePreview {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return ESTADOS_DE_PREVIEW.find((estado) => estado === texto) ?? "padrao";
}

/**
 * Limite de caracteres usado no cliente durante o protótipo. O servidor já aplica o mesmo limite
 * em `normalizarTexto` (`src/lib/domain/tarefas.ts`), que não pode ser importado aqui porque traz o Drizzle.
 * A spec técnica decide de onde o cliente lê essa regra, para ela não ficar duplicada.
 */
export const LIMITE_DE_CARACTERES = 200;
export const MENSAGEM_DO_LIMITE = `A tarefa pode ter até ${LIMITE_DE_CARACTERES} caracteres.`;

/** O contador aparece só perto do limite, para o campo ficar calmo no uso normal. */
export const CONTADOR_A_PARTIR_DE = 170;

/** `?estado=erro`: o servidor falha ao gravar. A mensagem é a mesma da action real. */
export const ERRO_AO_ANOTAR = "Não deu para anotar agora. Tente de novo.";

/** Tempo que a simulação leva para "responder", para dar para ver a tarefa entrar e sair. */
export const ESPERA_DA_SIMULACAO_MS = 700;

/** Lista de `?estado=erro`: já tem tarefas, para ver que a lista continua de pé quando uma falha. */
export const TAREFAS_DE_EXEMPLO: Tarefa[] = [
  { id: "exemplo-1", texto: "Responder e-mail do cliente", criadaEm: "2026-11-29T11:42:17.000Z" },
  { id: "exemplo-2", texto: "Revisar a apresentação de quinta com a Renata", criadaEm: "2026-11-29T11:43:05.000Z" },
];
