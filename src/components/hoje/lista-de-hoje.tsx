"use client";

import { startTransition, useEffect, useId, useMemo, useOptimistic, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  anotar,
  corrigir,
  remover as removerNoServidor,
  type ResultadoDeAnotar,
  type ResultadoDeCorrigir,
  type ResultadoDeRemover,
} from "@/app/(app)/actions";
import {
  ERRO_TAREFA_VAZIA,
  normalizarTexto,
  TAMANHO_MAXIMO_DA_TAREFA,
} from "@/lib/domain/texto-da-tarefa";
import { cn } from "@/lib/utils";
import type { Tarefa } from "@/lib/types/tarefa";
import { ATRASO_DA_FALHA_MS, CHAVE_DAS_MARCACOES, erroAoMarcar } from "@/lib/mocks/concluir-tarefa";
import { ItemDaTarefa } from "./item-da-tarefa";

/**
 * Protótipo da #14. Ainda não há action de concluir: a marcação fica neste navegador (localStorage), em todos os modos.
 * `memoria` anota, corrige e remove só nesta aba (lista de exemplo ou vazia, sem banco); `falha` faz isso e, além disso,
 * toda marcação falha e a tarefa volta para onde estava. Sem `simulacao`, anotar, corrigir e remover são os reais.
 */
export type Simulacao = "memoria" | "falha";

// As marcações (id → feita) ficam no localStorage: fechar e abrir de novo mantém a tarefa feita (AC-14.4).
const EVENTO_DAS_MARCACOES = "pauta-marcacoes";

function lerMarcacoes(): string {
  try {
    return window.localStorage.getItem(CHAVE_DAS_MARCACOES) ?? "{}";
  } catch {
    return "{}";
  }
}

function guardarMarcacao(id: string, feita: boolean) {
  try {
    const atuais = JSON.parse(lerMarcacoes()) as Record<string, boolean>;
    window.localStorage.setItem(CHAVE_DAS_MARCACOES, JSON.stringify({ ...atuais, [id]: feita }));
  } catch {
    // Sem localStorage (aba privada bloqueada), a marcação vale até recarregar.
  }
  window.dispatchEvent(new Event(EVENTO_DAS_MARCACOES));
}

function assinarMarcacoes(avisar: () => void) {
  window.addEventListener(EVENTO_DAS_MARCACOES, avisar);
  window.addEventListener("storage", avisar);
  return () => {
    window.removeEventListener(EVENTO_DAS_MARCACOES, avisar);
    window.removeEventListener("storage", avisar);
  };
}

async function anotarEmMemoria(texto: string): Promise<ResultadoDeAnotar> {
  return { ok: true, tarefa: { id: `memoria-${crypto.randomUUID()}`, texto, criadaEm: new Date().toISOString() } };
}

const SEM_TAREFAS: Tarefa[] = [];
const SEM_MARCACOES: Record<string, boolean> = {};

/** Por quanto tempo dá para desfazer uma remoção. Só depois disso o servidor é chamado (AC-13.3). */
const PRAZO_PARA_DESFAZER_MS = 5000;

const SEM_ITENS: string[] = [];

/** Mensagem da remoção que o servidor recusou: a tarefa voltou para o mesmo lugar. */
function erroAoRemover(texto: string) {
  return `Não deu para remover “${texto}”. Ela voltou para a lista; tente de novo.`;
}

/** Mensagem da remoção rejeitada (rede caiu, servidor fora do ar). */
function erroDeConexaoAoRemover(texto: string) {
  return `Não deu para remover “${texto}”. Confira a conexão; ela voltou para a lista.`;
}

function idDoAviso(idDaTarefa: string) {
  return `remocao-${idDaTarefa}`;
}

/** O contador aparece só perto do limite, para o campo ficar calmo no uso normal. */
const CONTADOR_A_PARTIR_DE = 170;

/** Mensagem da action rejeitada (rede caiu, servidor fora do ar). */
const ERRO_DE_CONEXAO = "Não deu para anotar agora. Confira a conexão e tente de novo.";

type Erro = { tipo: "limite" | "falha"; mensagem: string };

/** Mensagem da correção rejeitada (rede caiu, servidor fora do ar). */
const ERRO_DE_CONEXAO_AO_CORRIGIR = "Não deu para salvar a correção. Confira a conexão e tente de novo.";

type Falha = { id: string; mensagem: string; tentativa: string };

const SEM_CORRECOES: Record<string, string> = {};

export function ListaDeHoje({
  tarefas,
  feitasIniciais = SEM_ITENS,
  simulacao,
}: {
  tarefas: Tarefa[];
  /** Protótipo da #14: tarefas que já abrem feitas (só nos estados de preview). */
  feitasIniciais?: string[];
  simulacao?: Simulacao;
}) {
  const [anotadasEmMemoria, setAnotadasEmMemoria] = useState<Tarefa[]>(SEM_TAREFAS);
  const [removidasEmMemoria, setRemovidasEmMemoria] = useState<string[]>(SEM_ITENS);
  const [correcoesEmMemoria, setCorrecoesEmMemoria] = useState<Record<string, string>>(SEM_CORRECOES);
  const base = simulacao ? [...tarefas, ...anotadasEmMemoria] : tarefas;
  const [lista, adicionarNaHora] = useOptimistic(base, (atual: Tarefa[], nova: Tarefa) => [...atual, nova]);

  // Remoção (#13): a tarefa fica escondida (por cima da lista do servidor, que ainda a tem durante o prazo)
  // até o servidor confirmar. Desfazer só tira o id das escondidas, sem chamar o servidor.
  const [escondidas, setEscondidas] = useState<string[]>(SEM_ITENS);
  const [avisosDeRemocao, setAvisosDeRemocao] = useState<Record<string, string>>(SEM_CORRECOES);
  const prazos = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const visiveis = lista.filter((tarefa) => !escondidas.includes(tarefa.id) && !removidasEmMemoria.includes(tarefa.id));

  // Conclusão (#14): uma tarefa está pendente ou feita. As pendentes vêm primeiro, na ordem em que foram anotadas;
  // as feitas vêm depois, na mesma ordem (AC-14.1). Desmarcar devolve a tarefa ao lugar dela entre as pendentes (AC-14.2).
  const marcacoesGuardadas = useSyncExternalStore(assinarMarcacoes, lerMarcacoes, () => "{}");
  const marcacoes = useMemo(
    () => (simulacao === "falha" ? SEM_MARCACOES : (JSON.parse(marcacoesGuardadas) as Record<string, boolean>)),
    [marcacoesGuardadas, simulacao],
  );
  // `?estado=erro`: a marcação aparece na hora e, quando o "servidor" recusa, volta (com a mensagem embaixo).
  const [marcacoesEmEspera, setMarcacoesEmEspera] = useState<Record<string, boolean>>(SEM_MARCACOES);
  const [avisosDeMarcacao, setAvisosDeMarcacao] = useState<Record<string, string>>(SEM_CORRECOES);
  const ehFeita = (id: string) => marcacoesEmEspera[id] ?? marcacoes[id] ?? feitasIniciais.includes(id);
  const ordenadas = [...visiveis.filter((tarefa) => !ehFeita(tarefa.id)), ...visiveis.filter((tarefa) => ehFeita(tarefa.id))];

  useEffect(() => {
    const ativos = prazos.current;
    return () => ativos.forEach((prazo) => clearTimeout(prazo));
  }, []);
  // Correções mostradas na hora, por id da tarefa. A tarefa fica no mesmo lugar da lista (AC-12.1).
  const [correcoes, corrigirNaHora] = useOptimistic(
    SEM_CORRECOES,
    (atual: Record<string, string>, correcao: { id: string; texto: string }) => ({ ...atual, [correcao.id]: correcao.texto }),
  );
  const [editandoId, setEditandoId] = useState<string | null>(null);
  const [falhaDaCorrecao, setFalhaDaCorrecao] = useState<Falha | null>(null);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<Erro | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const campoId = useId();
  const erroId = useId();
  const contadorId = useId();

  const tamanho = texto.trim().length;
  const passouDoLimite = tamanho > TAMANHO_MAXIMO_DA_TAREFA;
  const mostrarContador = tamanho >= CONTADOR_A_PARTIR_DE;
  const descricao = [erro ? erroId : null, mostrarContador ? contadorId : null].filter(Boolean).join(" ") || undefined;

  function mudarTexto(valor: string) {
    setTexto(valor);
    // O aviso do limite some quando o texto volta a caber. O de falha fica até a próxima tarefa entrar.
    if (erro?.tipo === "limite" && valor.trim().length <= TAMANHO_MAXIMO_DA_TAREFA) setErro(null);
  }

  function confirmar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    // AC-11.1: o foco fica no campo, mesmo quando a pessoa confirma pelo botão.
    campo.current?.focus();
    const normalizado = normalizarTexto(texto);

    if (!normalizado.ok) {
      // AC-11.3: só espaços não cria tarefa. Sem mensagem: o campo só volta a ficar limpo.
      if (normalizado.erro === ERRO_TAREFA_VAZIA) {
        setTexto("");
        return;
      }
      // AC-11.5: acima de 200 não entra na lista, nem por um instante. O texto fica no campo para a pessoa cortar.
      setErro({ tipo: "limite", mensagem: normalizado.erro });
      return;
    }
    const limpo = normalizado.valor;

    // AC-11.1 e AC-11.4: o campo esvazia na hora e a tarefa entra sem os espaços das pontas.
    setTexto("");
    setErro(null);
    startTransition(async () => {
      // AC-11.2: a nova tarefa entra no fim da lista.
      adicionarNaHora({ id: `otimista-${crypto.randomUUID()}`, texto: limpo, criadaEm: new Date().toISOString() });
      // Uma action rejeitada (rede caiu) é tratada como a falha da action, sem subir para o error.tsx.
      let resultado: ResultadoDeAnotar;
      try {
        resultado = simulacao ? await anotarEmMemoria(limpo) : await anotar(limpo);
      } catch {
        resultado = { ok: false, erro: ERRO_DE_CONEXAO };
      }
      if (resultado.ok) {
        const anotada = resultado.tarefa;
        // Dentro da transição: a tarefa em memória entra junto com a saída da otimista, sem aparecer duas vezes.
        if (simulacao) startTransition(() => setAnotadasEmMemoria((atuais) => [...atuais, anotada]));
        return;
      }
      // Quem anota em sequência já pode estar digitando a próxima. O texto que falhou só volta
      // para o campo se ele estiver vazio; senão, a mensagem diz qual tarefa não entrou.
      const campoVazio = (campo.current?.value ?? "").trim() === "";
      if (campoVazio) {
        setTexto(limpo);
        setErro({ tipo: "falha", mensagem: resultado.erro });
      } else {
        setErro({ tipo: "falha", mensagem: `Não deu para anotar “${limpo}”. Tente de novo.` });
      }
    });
  }

  function corrigirTexto(id: string, novoTexto: string) {
    // A correção aparece na hora. Se o servidor recusar, o texto anterior volta (a otimista cai) e a edição
    // reabre com o que a pessoa tentou, para ela salvar de novo com Enter.
    setFalhaDaCorrecao(null);
    setEditandoId(null);
    // Nos estados de preview, as tarefas são de exemplo: a correção fica só nesta aba.
    if (simulacao) {
      setCorrecoesEmMemoria((atuais) => ({ ...atuais, [id]: novoTexto }));
      return;
    }
    startTransition(async () => {
      corrigirNaHora({ id, texto: novoTexto });
      let resultado: ResultadoDeCorrigir;
      try {
        resultado = await corrigir(id, novoTexto);
      } catch {
        resultado = { ok: false, erro: ERRO_DE_CONEXAO_AO_CORRIGIR };
      }
      if (resultado.ok) return;
      setFalhaDaCorrecao({ id, mensagem: resultado.erro, tentativa: novoTexto });
      setEditandoId(id);
    });
  }

  /** Depois que a lista renderiza de novo, põe o foco no botão Remover de uma tarefa (ou no campo, se não houver). */
  function focarDepois(idDaTarefa: string | null) {
    requestAnimationFrame(() => {
      const botao = idDaTarefa
        ? document.querySelector<HTMLButtonElement>(`[data-remover="${CSS.escape(idDaTarefa)}"]`)
        : null;
      (botao ?? campo.current)?.focus();
    });
  }

  function remover(tarefa: Tarefa, textoAtual: string) {
    // AC-13.1: a tarefa some na hora e o aviso oferece o desfazer. O foco vai para a tarefa seguinte
    // (ou a anterior), para dar para remover outra pelo teclado; sem nenhuma, vai para o campo (AC-13.4).
    const indice = ordenadas.findIndex((item) => item.id === tarefa.id);
    const vizinha = ordenadas[indice + 1] ?? ordenadas[indice - 1] ?? null;
    setEscondidas((atuais) => [...atuais, tarefa.id]);
    setAvisosDeRemocao((atuais) => Object.fromEntries(Object.entries(atuais).filter(([id]) => id !== tarefa.id)));
    focarDepois(vizinha?.id ?? null);

    prazos.current.set(
      tarefa.id,
      setTimeout(() => tornarDefinitiva(tarefa.id, textoAtual), PRAZO_PARA_DESFAZER_MS),
    );
    toast(`“${textoAtual}” saiu da lista.`, {
      id: idDoAviso(tarefa.id),
      // O prazo é o do setTimeout acima: o aviso do Sonner pausa com o mouse em cima e não pode esticar o prazo.
      duration: Infinity,
      action: { label: "Desfazer", onClick: () => desfazer(tarefa.id) },
      // Arrastar o aviso para fora é aceitar a remoção: ela vira definitiva na hora.
      onDismiss: () => {
        if (prazos.current.has(tarefa.id)) tornarDefinitiva(tarefa.id, textoAtual);
      },
    });
  }

  function desfazer(id: string) {
    // AC-13.2: a tarefa volta para o mesmo lugar, porque a lista nunca deixou de tê-la; ela só estava escondida.
    const prazo = prazos.current.get(id);
    if (prazo === undefined) return;
    clearTimeout(prazo);
    prazos.current.delete(id);
    setEscondidas((atuais) => atuais.filter((escondida) => escondida !== id));
    toast.dismiss(idDoAviso(id));
    focarDepois(id);
  }

  function tornarDefinitiva(id: string, textoAtual: string) {
    // AC-13.3: acabou o prazo. O aviso some e o servidor apaga. A tarefa continua escondida até ele responder;
    // com sucesso, o refresh() da action já traz a lista sem ela. Na falha, ela volta ao mesmo lugar (ordem por criadaEm).
    const prazo = prazos.current.get(id);
    if (prazo !== undefined) clearTimeout(prazo);
    prazos.current.delete(id);
    toast.dismiss(idDoAviso(id));
    // Nos estados de preview, as tarefas são de exemplo: a remoção fica só nesta aba.
    if (simulacao) {
      setRemovidasEmMemoria((atuais) => [...atuais, id]);
      setEscondidas((atuais) => atuais.filter((escondida) => escondida !== id));
      return;
    }
    startTransition(async () => {
      let resultado: ResultadoDeRemover;
      let mensagem = erroAoRemover(textoAtual);
      try {
        resultado = await removerNoServidor(id);
      } catch {
        resultado = { ok: false, erro: "" };
        mensagem = erroDeConexaoAoRemover(textoAtual);
      }
      // Dentro da transição: a saída das escondidas entra junto com a lista nova do servidor, sem flash.
      startTransition(() => {
        if (!resultado.ok) setAvisosDeRemocao((atuais) => ({ ...atuais, [id]: mensagem }));
        setEscondidas((atuais) => atuais.filter((escondida) => escondida !== id));
      });
    });
  }

  function alternar(tarefa: Tarefa, textoAtual: string, feita: boolean) {
    // AC-14.1 e AC-14.2: marcar e desmarcar são o mesmo gesto. A tarefa muda de lugar na hora, sem som,
    // animação nem pontos (AC-14.3). O foco acompanha a caixa da tarefa, que mudou de lugar.
    setAvisosDeMarcacao((atuais) => Object.fromEntries(Object.entries(atuais).filter(([id]) => id !== tarefa.id)));
    focarCaixaDepois(tarefa.id);
    if (simulacao !== "falha") {
      guardarMarcacao(tarefa.id, feita);
      return;
    }
    // `?estado=erro`: o "servidor" recusa e a tarefa volta para onde estava, com o motivo embaixo dela.
    setMarcacoesEmEspera((atuais) => ({ ...atuais, [tarefa.id]: feita }));
    setTimeout(() => {
      setMarcacoesEmEspera((atuais) => Object.fromEntries(Object.entries(atuais).filter(([id]) => id !== tarefa.id)));
      setAvisosDeMarcacao((atuais) => ({ ...atuais, [tarefa.id]: erroAoMarcar(textoAtual, feita) }));
      focarCaixaDepois(tarefa.id);
    }, ATRASO_DA_FALHA_MS);
  }

  /** Depois que a lista renderiza de novo, põe o foco na caixa de marcar de uma tarefa. */
  function focarCaixaDepois(idDaTarefa: string) {
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(`[data-concluir="${CSS.escape(idDaTarefa)}"]`)?.focus();
    });
  }

  return (
    <Card>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <form onSubmit={confirmar} className="flex gap-2">
            <Label htmlFor={campoId} className="sr-only">
              Nova tarefa
            </Label>
            <Input
              ref={campo}
              id={campoId}
              value={texto}
              onChange={(evento) => mudarTexto(evento.target.value)}
              placeholder="Anote uma tarefa"
              autoComplete="off"
              autoFocus
              aria-invalid={erro?.tipo === "limite" || passouDoLimite ? true : undefined}
              aria-describedby={descricao}
              className="h-11"
            />
            <Button type="submit" className="h-11 px-4">
              Anotar
            </Button>
          </form>
          {erro || mostrarContador ? (
            <div className="flex items-start justify-between gap-4">
              {erro ? (
                <p id={erroId} role="alert" className="text-sm text-destructive">
                  {erro.mensagem}
                </p>
              ) : (
                <span />
              )}
              {mostrarContador ? (
                <p
                  id={contadorId}
                  className={cn(
                    "shrink-0 text-xs tabular-nums",
                    passouDoLimite ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {tamanho} de {TAMANHO_MAXIMO_DA_TAREFA}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>

        {visiveis.length === 0 ? (
          <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
            Nada para hoje ainda. Anote a primeira tarefa.
          </p>
        ) : (
          <>
            <Separator />
            <ul aria-label="Tarefas de hoje" className="flex flex-col">
              {ordenadas.map((tarefa) => {
                const textoAtual = correcoes[tarefa.id] ?? correcoesEmMemoria[tarefa.id] ?? tarefa.texto;
                const feita = ehFeita(tarefa.id);
                return (
                  <ItemDaTarefa
                    key={tarefa.id}
                    idDaTarefa={tarefa.id}
                    feita={feita}
                    aoAlternar={() => alternar(tarefa, textoAtual, !feita)}
                    aoRemover={() => remover(tarefa, textoAtual)}
                    aviso={avisosDeRemocao[tarefa.id] ?? avisosDeMarcacao[tarefa.id] ?? null}
                    texto={textoAtual}
                    editando={editandoId === tarefa.id}
                    desabilitado={tarefa.id.startsWith("otimista-")}
                    falha={falhaDaCorrecao?.id === tarefa.id ? falhaDaCorrecao : null}
                    aoEditar={() => {
                      setFalhaDaCorrecao(null);
                      setEditandoId(tarefa.id);
                    }}
                    aoCancelar={() => {
                      setFalhaDaCorrecao(null);
                      setEditandoId(null);
                    }}
                    aoSalvar={(novoTexto) => corrigirTexto(tarefa.id, novoTexto)}
                  />
                );
              })}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export function ListaCarregando() {
  return (
    <Card aria-busy="true" aria-label="Carregando a lista de hoje">
      <CardContent className="flex flex-col gap-4">
        <div className="flex gap-2">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 w-20" />
        </div>
        <Skeleton className="h-11 w-full" />
        <Skeleton className="h-11 w-5/6" />
        <Skeleton className="h-11 w-2/3" />
      </CardContent>
    </Card>
  );
}
