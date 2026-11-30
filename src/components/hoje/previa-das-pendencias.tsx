"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import {
  DATA_DE_HOJE,
  DATA_DE_ONTEM,
  LISTA_DE_ONTEM_AS_23H50,
  relogioDaPrevia,
  virarODia,
} from "@/lib/mocks/pendencias-para-hoje";
import { useRouter } from "next/navigation";
import type { Tarefa } from "@/lib/types/tarefa";
import { DataDeHoje } from "./data-de-hoje";
import { ErroDaLista } from "./erro-da-lista";
import { ListaDeHoje } from "./lista-de-hoje";

/**
 * Protótipo da #16: os estados de preview que precisam de componente no navegador. Não faz parte do produto:
 * o /fsf:dev apaga este arquivo junto com os mocks.
 */

/**
 * `?estado=erro`: o mesmo aviso do error.tsx da rota, sem lançar erro (a prévia não suja o console).
 * Tentar de novo simula o sucesso: abre a lista com as pendências.
 */
export function ErroDaPrevia() {
  const router = useRouter();
  return <ErroDaLista aoTentarDeNovo={() => router.replace("/?estado=padrao")} />;
}

/** `?estado=virada`: mostra o dia virando à meia-noite sem esperar o relógio. */
function useVirou() {
  return useSyncExternalStore(relogioDaPrevia.assinar, relogioDaPrevia.virou, relogioDaPrevia.virouNoServidor);
}

/** A data do cabeçalho na prévia: sábado antes da virada, domingo depois (AC-16.4). */
export function DataDaPrevia() {
  return <DataDeHoje data={useVirou() ? DATA_DE_HOJE : DATA_DE_ONTEM} />;
}

export function PreviaDaVirada() {
  const virou = useVirou();
  const [tarefasDeHoje, setTarefasDeHoje] = useState<Tarefa[]>([]);
  // A lista de sábado como está na tela, com o que a pessoa anotou, marcou ou corrigiu antes da virada.
  const listaDeOntem = useRef<Tarefa[]>(LISTA_DE_ONTEM_AS_23H50);
  const guardar = useCallback((tarefas: Tarefa[]) => {
    listaDeOntem.current = tarefas;
  }, []);

  // A prévia sempre começa às 23h50, mesmo voltando de outra página.
  useEffect(() => {
    relogioDaPrevia.mudar(false);
  }, []);

  function avancar() {
    setTarefasDeHoje(virarODia(listaDeOntem.current));
    relogioDaPrevia.mudar(true);
  }

  function voltar() {
    listaDeOntem.current = LISTA_DE_ONTEM_AS_23H50;
    relogioDaPrevia.mudar(false);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
        <p aria-live="polite">
          {virou ? (
            <>
              Prévia: domingo, <span className="tabular-nums">00h10</span>. As pendentes passaram para hoje.
            </>
          ) : (
            <>
              Prévia: sábado, <span className="tabular-nums">23h50</span>.
            </>
          )}
        </p>
        <Button variant="outline" size="sm" onClick={virou ? voltar : avancar}>
          {virou ? "Voltar para 23h50" : "Avançar para 00h10"}
        </Button>
      </div>
      {virou ? (
        <ListaDeHoje key="hoje" tarefas={tarefasDeHoje} simulacao={{}} />
      ) : (
        <ListaDeHoje key="ontem" tarefas={LISTA_DE_ONTEM_AS_23H50} simulacao={{ aoMudar: guardar }} />
      )}
    </>
  );
}
