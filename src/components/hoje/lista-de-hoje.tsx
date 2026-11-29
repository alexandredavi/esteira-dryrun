"use client";

import { startTransition, useId, useOptimistic, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { anotar, type ResultadoDeAnotar } from "@/app/(app)/actions";
import {
  ERRO_TAREFA_VAZIA,
  normalizarTexto,
  TAMANHO_MAXIMO_DA_TAREFA,
} from "@/lib/domain/texto-da-tarefa";
import { cn } from "@/lib/utils";
import type { Tarefa } from "@/lib/types/tarefa";
import { ERRO_AO_CORRIGIR, ESPERA_DA_SIMULACAO_MS } from "@/lib/mocks/editar-tarefa";
import { ItemDaTarefa } from "./item-da-tarefa";

/** O contador aparece só perto do limite, para o campo ficar calmo no uso normal. */
const CONTADOR_A_PARTIR_DE = 170;

/** Mensagem da action rejeitada (rede caiu, servidor fora do ar). */
const ERRO_DE_CONEXAO = "Não deu para anotar agora. Confira a conexão e tente de novo.";

type Erro = { tipo: "limite" | "falha"; mensagem: string };

/**
 * Protótipo da #12. Ainda não há action de editar: a correção vale só nesta aba, em todos os modos.
 * `memoria` também anota só nesta aba (lista de exemplo ou vazia, sem banco); `falha` faz toda correção falhar.
 * Sem `simulacao`, a lista e o anotar são os reais (#8 e #11).
 */
export type Simulacao = "memoria" | "falha";

type Falha = { id: string; mensagem: string; tentativa: string };

async function anotarEmMemoria(texto: string): Promise<ResultadoDeAnotar> {
  return { ok: true, tarefa: { id: `memoria-${crypto.randomUUID()}`, texto, criadaEm: new Date().toISOString() } };
}

async function corrigirSimulado(simulacao: Simulacao | undefined): Promise<{ ok: true } | { ok: false; erro: string }> {
  await new Promise((resolver) => setTimeout(resolver, ESPERA_DA_SIMULACAO_MS));
  return simulacao === "falha" ? { ok: false, erro: ERRO_AO_CORRIGIR } : { ok: true };
}

export function ListaDeHoje({ tarefas, simulacao }: { tarefas: Tarefa[]; simulacao?: Simulacao }) {
  const [anotadasEmMemoria, setAnotadasEmMemoria] = useState<Tarefa[]>([]);
  const base = simulacao ? [...tarefas, ...anotadasEmMemoria] : tarefas;
  const [lista, adicionarNaHora] = useOptimistic(base, (atual: Tarefa[], nova: Tarefa) => [...atual, nova]);
  // Correções feitas nesta aba, por id da tarefa. A tarefa fica no mesmo lugar da lista (AC-12.1).
  const [correcoes, setCorrecoes] = useState<Record<string, string>>({});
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
        if (simulacao) setAnotadasEmMemoria((atuais) => [...atuais, anotada]);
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

  function corrigir(id: string, anterior: string, novoTexto: string) {
    // A correção aparece na hora. Se o servidor recusar, o texto anterior volta e a edição reabre
    // com o que a pessoa tentou, para ela salvar de novo com Enter.
    setCorrecoes((atuais) => ({ ...atuais, [id]: novoTexto }));
    setFalhaDaCorrecao(null);
    setEditandoId(null);
    void corrigirSimulado(simulacao).then((resultado) => {
      if (resultado.ok) return;
      setCorrecoes((atuais) => ({ ...atuais, [id]: anterior }));
      setFalhaDaCorrecao({ id, mensagem: resultado.erro, tentativa: novoTexto });
      setEditandoId(id);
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

        {lista.length === 0 ? (
          <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
            Nada para hoje ainda. Anote a primeira tarefa.
          </p>
        ) : (
          <>
            <Separator />
            <ul aria-label="Tarefas de hoje" className="flex flex-col">
              {lista.map((tarefa) => {
                const textoAtual = correcoes[tarefa.id] ?? tarefa.texto;
                return (
                  <ItemDaTarefa
                    key={tarefa.id}
                    texto={textoAtual}
                    editando={editandoId === tarefa.id}
                    falha={falhaDaCorrecao?.id === tarefa.id ? falhaDaCorrecao : null}
                    aoEditar={() => {
                      setFalhaDaCorrecao(null);
                      setEditandoId(tarefa.id);
                    }}
                    aoCancelar={() => {
                      setFalhaDaCorrecao(null);
                      setEditandoId(null);
                    }}
                    aoSalvar={(novoTexto) => corrigir(tarefa.id, textoAtual, novoTexto)}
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
