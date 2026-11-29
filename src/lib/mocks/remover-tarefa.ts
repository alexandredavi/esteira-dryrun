import type { Tarefa } from "@/lib/types/tarefa";

/**
 * Protótipo da #13 (remover uma tarefa com opção de desfazer).
 * Ainda não existe action de remover: em todos os estados, a remoção vale só nesta aba.
 * - sem `?estado=`: lista real do aparelho (#8), anotar e corrigir reais (#11, #12); a remoção fica nesta aba.
 * - `padrao`: lista de exemplo em memória (tem "Comprar café", dos critérios da #13).
 * - `vazio`: lista em memória, começa sem tarefas. Anote "Comprar café" e remova para ver o AC-13.4.
 * - `carregando`: o esqueleto da lista.
 * - `erro`: lista de exemplo em memória; quando o prazo de desfazer acaba, a remoção falha e a tarefa volta.
 * O /esteira:dev troca este arquivo pelo que a spec técnica decidir.
 */
export const ESTADOS_DE_PREVIEW = ["padrao", "vazio", "carregando", "erro"] as const;
export type EstadoDePreview = (typeof ESTADOS_DE_PREVIEW)[number];

/** `null` quando não há `?estado=` (ou ele não é conhecido): a página usa os dados reais. */
export function lerEstadoDePreview(valor: string | string[] | undefined): EstadoDePreview | null {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return ESTADOS_DE_PREVIEW.find((estado) => estado === texto) ?? null;
}

/** Tarefas de uma manhã comum da persona. "Comprar café" é a dos critérios de aceite. */
export const TAREFAS_DE_EXEMPLO: Tarefa[] = [
  { id: "exemplo-13-1", texto: "Mandar o relatório de outubro para a Cristiane", criadaEm: "2026-11-30T10:38:12.000Z" },
  { id: "exemplo-13-2", texto: "Comprar café", criadaEm: "2026-11-30T10:51:47.000Z" },
  { id: "exemplo-13-3", texto: "Remarcar o dentista para depois do dia 12", criadaEm: "2026-11-30T11:24:05.000Z" },
  { id: "exemplo-13-4", texto: "Conferir o boleto da escola do Theo", criadaEm: "2026-11-30T12:09:33.000Z" },
  { id: "exemplo-13-5", texto: "Separar as notas fiscais da Mendes Contabilidade", criadaEm: "2026-11-30T14:16:58.000Z" },
];

/** Por quanto tempo dá para desfazer uma remoção. Depois disso, ela é definitiva (AC-13.3). */
export const PRAZO_PARA_DESFAZER_MS = 5000;

/** `?estado=erro`: o servidor recusa a remoção definitiva e a tarefa volta para o mesmo lugar. */
export function erroAoRemover(texto: string) {
  return `Não deu para remover “${texto}”. Ela voltou para a lista; tente de novo.`;
}

/** Onde a aba guarda as remoções definitivas, para elas continuarem valendo ao recarregar a página (AC-13.3). */
export const CHAVE_DAS_REMOVIDAS = "pauta-prototipo-13-removidas";
