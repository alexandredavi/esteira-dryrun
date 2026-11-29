import type { Tarefa } from "@/lib/types/tarefa";

/**
 * Protótipo da #14 (marcar e desmarcar uma tarefa como feita).
 * Ainda não existe action de concluir: em todos os estados, a marcação fica guardada neste navegador (localStorage).
 * - sem `?estado=`: lista real do aparelho; anotar, corrigir e remover reais (#8, #11, #12, #13). Só a marcação é local.
 * - `padrao`: lista de exemplo em memória, com "Pagar boleto" e "Revisar a apresentação" pendentes e uma tarefa já feita.
 * - `vazio`: lista em memória que começa sem tarefas. Anote e marque sem banco.
 * - `carregando`: o esqueleto da lista.
 * - `erro`: lista de exemplo em memória; toda marcação (ou desmarcação) falha e a tarefa volta para onde estava.
 * O /esteira:dev troca este arquivo pelo que a spec técnica decidir.
 */
export const ESTADOS_DE_PREVIEW = ["padrao", "vazio", "carregando", "erro"] as const;
export type EstadoDePreview = (typeof ESTADOS_DE_PREVIEW)[number];

/** `null` quando não há `?estado=` (ou ele não é conhecido): a página usa os dados reais. */
export function lerEstadoDePreview(valor: string | string[] | undefined): EstadoDePreview | null {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return ESTADOS_DE_PREVIEW.find((estado) => estado === texto) ?? null;
}

/** Uma manhã comum da persona. "Pagar boleto" e "Revisar a apresentação" são as dos critérios de aceite. */
export const TAREFAS_DE_EXEMPLO: Tarefa[] = [
  { id: "exemplo-14-1", texto: "Pagar boleto", criadaEm: "2026-11-29T10:42:19.000Z" },
  { id: "exemplo-14-2", texto: "Revisar a apresentação", criadaEm: "2026-11-29T10:57:03.000Z" },
  { id: "exemplo-14-3", texto: "Responder a Juliana sobre o orçamento do evento", criadaEm: "2026-11-29T11:31:46.000Z" },
  { id: "exemplo-14-4", texto: "Ligar para a farmácia de manipulação", criadaEm: "2026-11-29T12:08:27.000Z" },
  { id: "exemplo-14-5", texto: "Buscar o Theo na natação às 17h40", criadaEm: "2026-11-29T13:22:54.000Z" },
];

/** Já feita quando a página abre, para dar para ver o desmarcar (AC-14.2) sem marcar antes. */
export const FEITAS_DE_EXEMPLO = ["exemplo-14-4"];

/** Onde o navegador guarda as marcações, para elas continuarem ao fechar e abrir de novo (AC-14.4). */
export const CHAVE_DAS_MARCACOES = "pauta-prototipo-14-feitas";

/** `?estado=erro`: quanto tempo o "servidor" leva para recusar a marcação. */
export const ATRASO_DA_FALHA_MS = 700;

/** `?estado=erro`: o servidor recusou e a tarefa voltou para onde estava. */
export function erroAoMarcar(texto: string, feita: boolean) {
  return feita
    ? `Não deu para marcar “${texto}” como feita. Tente de novo.`
    : `Não deu para desmarcar “${texto}”. Tente de novo.`;
}
