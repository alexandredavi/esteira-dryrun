import type { Tarefa } from "@/lib/types/tarefa";

/**
 * Protótipo da #16 (receber as pendências de ontem na lista de hoje).
 * Sem `?estado=`, a página é a real, intacta. Com `?estado=`, a lista roda só nesta aba, sem banco:
 * - `padrao`: hoje, domingo 29/11, com Pagar boleto e Revisar a apresentação vindas de sábado (pendentes, nessa
 *   ordem) e uma tarefa anotada hoje depois delas. O que a pessoa anotar entra depois de todas (AC-16.1, AC-16.2).
 * - `vazio`: ontem tudo ficou feito, então hoje começa sem nada (AC-16.3).
 * - `carregando`: o esqueleto da lista.
 * - `erro`: a tela de erro real da lista (a passagem das pendências falhou).
 * - `virada`: sábado, 23h50, com uma pendente e uma feita. O botão de prévia avança para 00h10 de domingo: a data
 *   muda, a pendente passa para hoje e a feita sai (AC-16.3, AC-16.4).
 * O /fsf:dev apaga este arquivo: a passagem real acontece no servidor, ao abrir num dia novo.
 */
export const ESTADOS_DE_PREVIEW = ["padrao", "vazio", "carregando", "erro", "virada"] as const;
export type EstadoDePreview = (typeof ESTADOS_DE_PREVIEW)[number];

/** `null` quando não há `?estado=` (ou ele não é conhecido): a página usa os dados reais. */
export function lerEstadoDePreview(valor: string | string[] | undefined): EstadoDePreview | null {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return ESTADOS_DE_PREVIEW.find((estado) => estado === texto) ?? null;
}

/** Datas fixas da prévia, no formato da tela (o mesmo de formatarDataDeHoje). */
export const DATA_DE_ONTEM = "Sábado, 28/11/2026";
export const DATA_DE_HOJE = "Domingo, 29/11/2026";

/** Sábado de quem está fechando o mês: anotadas ao longo do dia (horários em UTC; -03:00 em São Paulo). */
const PAGAR_BOLETO: Tarefa = {
  id: "exemplo-16-1",
  texto: "Pagar boleto",
  criadaEm: "2026-11-28T12:17:43.000Z",
  feitaEm: null,
};
const COMPRAR_CAFE: Tarefa = {
  id: "exemplo-16-2",
  texto: "Comprar café",
  criadaEm: "2026-11-28T13:42:09.000Z",
  feitaEm: "2026-11-28T18:26:51.000Z",
};
const REVISAR_APRESENTACAO: Tarefa = {
  id: "exemplo-16-3",
  texto: "Revisar a apresentação",
  criadaEm: "2026-11-28T19:05:22.000Z",
  feitaEm: null,
};

/** `?estado=padrao`: o que veio de sábado, mais uma tarefa anotada domingo de manhã. */
export const LISTA_DE_HOJE_COM_PENDENCIAS: Tarefa[] = [
  PAGAR_BOLETO,
  REVISAR_APRESENTACAO,
  {
    id: "exemplo-16-4",
    texto: "Responder a Dra. Helena sobre o orçamento",
    criadaEm: "2026-11-29T11:38:14.000Z",
    feitaEm: null,
  },
];

/** `?estado=virada`: a lista de sábado às 23h50, antes de o dia virar. */
export const LISTA_DE_ONTEM_AS_23H50: Tarefa[] = [PAGAR_BOLETO, COMPRAR_CAFE];

/**
 * A regra da virada, em memória: as pendentes passam para hoje na mesma ordem (a de anotação, que já as põe antes
 * de tudo o que for anotado hoje) e as feitas ficam no dia delas.
 */
export function virarODia(tarefasDeOntem: Tarefa[]): Tarefa[] {
  return tarefasDeOntem
    .filter((tarefa) => tarefa.feitaEm === null)
    .sort((a, b) => a.criadaEm.localeCompare(b.criadaEm) || a.id.localeCompare(b.id));
}

/**
 * Relógio da prévia `virada`: a data no cabeçalho e a lista ficam em boundaries de Suspense diferentes, então
 * dividem este estado em memória (só no navegador, só nesta aba).
 */
let virou = false;
const ouvintes = new Set<() => void>();

export const relogioDaPrevia = {
  virou: () => virou,
  /** No servidor, a prévia sempre começa às 23h50. */
  virouNoServidor: () => false,
  assinar(ouvinte: () => void) {
    ouvintes.add(ouvinte);
    return () => {
      ouvintes.delete(ouvinte);
    };
  },
  mudar(valor: boolean) {
    virou = valor;
    ouvintes.forEach((ouvinte) => ouvinte());
  },
};
