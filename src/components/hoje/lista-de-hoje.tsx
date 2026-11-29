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
  CONTADOR_A_PARTIR_DE,
  ERRO_AO_ANOTAR,
  ESPERA_DA_SIMULACAO_MS,
  LIMITE_DE_CARACTERES,
  MENSAGEM_DO_LIMITE,
} from "@/lib/mocks/anotar-em-sequencia";
import { cn } from "@/lib/utils";
import type { Tarefa } from "@/lib/types/tarefa";

/**
 * Protótipo da #11: `memoria` anota só nesta aba e `falha` simula o servidor recusando.
 * Sem `simulacao`, a lista usa a action real (#8).
 */
export type Simulacao = "memoria" | "falha";

type Erro = { tipo: "limite" | "falha"; mensagem: string };

async function anotarSimulado(simulacao: Simulacao, texto: string): Promise<ResultadoDeAnotar> {
  await new Promise((resolver) => setTimeout(resolver, ESPERA_DA_SIMULACAO_MS));
  if (simulacao === "falha") return { ok: false, erro: ERRO_AO_ANOTAR };
  return { ok: true, tarefa: { id: `simulada-${crypto.randomUUID()}`, texto, criadaEm: new Date().toISOString() } };
}

export function ListaDeHoje({ tarefas, simulacao }: { tarefas: Tarefa[]; simulacao?: Simulacao }) {
  const [anotadasNaSimulacao, setAnotadasNaSimulacao] = useState<Tarefa[]>([]);
  const base = simulacao ? [...tarefas, ...anotadasNaSimulacao] : tarefas;
  const [lista, adicionarNaHora] = useOptimistic(base, (atual: Tarefa[], nova: Tarefa) => [...atual, nova]);
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<Erro | null>(null);
  const campo = useRef<HTMLInputElement>(null);
  const campoId = useId();
  const erroId = useId();
  const contadorId = useId();

  const tamanho = texto.trim().length;
  const passouDoLimite = tamanho > LIMITE_DE_CARACTERES;
  const mostrarContador = tamanho >= CONTADOR_A_PARTIR_DE;
  const descricao = [erro ? erroId : null, mostrarContador ? contadorId : null].filter(Boolean).join(" ") || undefined;

  function mudarTexto(valor: string) {
    setTexto(valor);
    // O aviso do limite some quando o texto volta a caber. O de falha fica até a próxima tarefa entrar.
    if (erro?.tipo === "limite" && valor.trim().length <= LIMITE_DE_CARACTERES) setErro(null);
  }

  function confirmar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    // AC-11.1: o foco fica no campo, mesmo quando a pessoa confirma pelo botão.
    campo.current?.focus();
    const limpo = texto.trim();

    // AC-11.3: só espaços não cria tarefa. Sem mensagem: o campo só volta a ficar limpo.
    if (!limpo) {
      setTexto("");
      return;
    }
    // AC-11.5: acima de 200 não entra na lista, nem por um instante. O texto fica no campo para a pessoa cortar.
    if (limpo.length > LIMITE_DE_CARACTERES) {
      setErro({ tipo: "limite", mensagem: MENSAGEM_DO_LIMITE });
      return;
    }

    // AC-11.1 e AC-11.4: o campo esvazia na hora e a tarefa entra sem os espaços das pontas.
    setTexto("");
    setErro(null);
    startTransition(async () => {
      // AC-11.2: a nova tarefa entra no fim da lista.
      adicionarNaHora({ id: `otimista-${crypto.randomUUID()}`, texto: limpo, criadaEm: new Date().toISOString() });
      const resultado = simulacao ? await anotarSimulado(simulacao, limpo) : await anotar(limpo);
      if (resultado.ok) {
        if (simulacao) startTransition(() => setAnotadasNaSimulacao((atuais) => [...atuais, resultado.tarefa]));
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
                  {tamanho} de {LIMITE_DE_CARACTERES}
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
              {lista.map((tarefa) => (
                <li key={tarefa.id} className="flex min-h-11 items-center border-b py-2 text-base last:border-b-0">
                  {/* Uma tarefa de 200 caracteres sem espaço quebra a linha em vez de vazar no celular. */}
                  <span className="min-w-0 wrap-break-word">{tarefa.texto}</span>
                </li>
              ))}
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
