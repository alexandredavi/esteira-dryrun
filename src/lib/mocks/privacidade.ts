/**
 * Estados de preview da página de privacidade (#10), escolhidos por `?estado=` na URL.
 * O conteúdo da página é texto fixo, então não existe um estado "vazio": `?estado=vazio`
 * (ou qualquer valor desconhecido) mostra o conteúdo normal.
 * O /esteira:dev decide se mantém ou remove este seletor.
 */
export const ESTADOS_DA_PRIVACIDADE = ["padrao", "carregando", "erro"] as const;
export type EstadoDaPrivacidade = (typeof ESTADOS_DA_PRIVACIDADE)[number];

export function lerEstadoDaPrivacidade(valor: string | string[] | undefined): EstadoDaPrivacidade {
  const texto = Array.isArray(valor) ? valor[0] : valor;
  return ESTADOS_DA_PRIVACIDADE.find((estado) => estado === texto) ?? "padrao";
}
