import type { Tarefa } from "@/lib/types/tarefa";

/**
 * Protótipo da #12 (corrigir o texto de uma tarefa).
 * Ainda não existe action de editar: em todos os estados, a correção vale só nesta aba.
 * - sem `?estado=`: lista real do aparelho (#8) e action `anotar` real; a correção fica em memória.
 * - `padrao`: lista de exemplo em memória (tem "Ligar pro contador", do AC-12.1).
 * - `vazio`: lista em memória, começa sem tarefas. Anote e corrija sem tocar no banco.
 * - `carregando`: o esqueleto da lista.
 * - `erro`: lista de exemplo em memória; toda correção falha depois de um instante.
 * O /esteira:dev troca este arquivo pelo que a spec técnica decidir.
 */
export const ESTADOS_DE_PREVIEW = ["padrao", "vazio", "carregando", "erro"] as const;
export type EstadoDePreview = (typeof ESTADOS_DE_PREVIEW)[number];

/** `null` quando não há `?estado=` (ou ele não é conhecido): a página usa os dados reais. */
export function lerEstadoDePreview(valor: string | string[] | undefined): EstadoDePreview | null {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return ESTADOS_DE_PREVIEW.find((estado) => estado === texto) ?? null;
}

/** Tarefas de um dia comum da persona, anotadas ao longo da manhã. */
export const TAREFAS_DE_EXEMPLO: Tarefa[] = [
  { id: "exemplo-1", texto: "Ligar pro contador", criadaEm: "2026-11-30T10:42:17.000Z" },
  { id: "exemplo-2", texto: "Responder a Marisa sobre o orçamento da reforma", criadaEm: "2026-11-30T10:47:03.000Z" },
  { id: "exemplo-3", texto: "Buscar o exame no laboratório até as 17h", criadaEm: "2026-11-30T11:15:48.000Z" },
  { id: "exemplo-4", texto: "Pagar a 3ª parcela do IPTU", criadaEm: "2026-11-30T12:03:29.000Z" },
  { id: "exemplo-5", texto: "Revisar a proposta da Ferreira & Lima", criadaEm: "2026-11-30T13:38:51.000Z" },
];

/** Quanto a simulação espera antes de responder, para dar para ver a correção entrando e voltando. */
export const ESPERA_DA_SIMULACAO_MS = 700;

/** `?estado=erro`: o servidor recusa a correção. */
export const ERRO_AO_CORRIGIR = "Não deu para salvar a correção. Tente de novo.";
