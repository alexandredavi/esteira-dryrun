import type { Tarefa } from "@/lib/types/tarefa";

/**
 * Protótipo da #15 (ver o progresso do dia).
 * O progresso é contado na tela a partir da lista ("X de Y feitas"). Neste protótipo ele aparece só nos estados
 * de preview: o teste de aceite AC-14.3 compara o texto da página antes e depois de marcar, e o contador mudaria
 * esse texto. A spec técnica decide o ajuste do teste (veja a seção Design da spec).
 * - sem `?estado=`: lista real do aparelho, sem o progresso (igual à #14).
 * - `padrao`: lista de exemplo em memória com 3 tarefas, 1 já feita (AC-15.1). Anotar, marcar, corrigir e remover
 *   funcionam só nesta aba, sem banco.
 * - `vazio`: lista em memória sem tarefas; o progresso não aparece até a primeira tarefa entrar (AC-15.4).
 * - `carregando`: o esqueleto da lista.
 * - `erro`: lista de exemplo em memória; toda marcação falha e o progresso volta ao número de antes.
 * O /esteira:dev troca este arquivo pelo que a spec técnica decidir.
 */
export const ESTADOS_DE_PREVIEW = ["padrao", "vazio", "carregando", "erro"] as const;
export type EstadoDePreview = (typeof ESTADOS_DE_PREVIEW)[number];

/** `null` quando não há `?estado=` (ou ele não é conhecido): a página usa os dados reais. */
export function lerEstadoDePreview(valor: string | string[] | undefined): EstadoDePreview | null {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return ESTADOS_DE_PREVIEW.find((estado) => estado === texto) ?? null;
}

/** Um dia comum de quem estuda com rotina própria: 3 tarefas, 1 feita ("1 de 3 feitas", AC-15.1). */
export const TAREFAS_DE_EXEMPLO: Tarefa[] = [
  {
    id: "exemplo-15-1",
    texto: "Revisar o resumo de Bioquímica",
    criadaEm: "2026-11-29T10:14:37.000Z",
    feitaEm: null,
  },
  {
    id: "exemplo-15-2",
    texto: "Pagar a matrícula da academia",
    criadaEm: "2026-11-29T10:21:52.000Z",
    feitaEm: "2026-11-29T11:48:09.000Z",
  },
  {
    id: "exemplo-15-3",
    texto: "Mandar o relatório do estágio para a Profa. Lúcia",
    criadaEm: "2026-11-29T11:03:18.000Z",
    feitaEm: null,
  },
];

/** `?estado=erro`: quanto tempo o "servidor" leva para recusar a marcação. */
export const ATRASO_DA_FALHA_MS = 700;
