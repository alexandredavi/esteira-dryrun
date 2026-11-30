import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getDb } from "@/db";
import { AvisoDoAparelho } from "@/components/hoje/aviso-do-aparelho";
import { DataDeHoje, DataDeHojeCarregando } from "@/components/hoje/data-de-hoje";
import { ListaCarregando, ListaDeHoje } from "@/components/hoje/lista-de-hoje";
import { DataDaPrevia, ErroDaPrevia, PreviaDaVirada } from "@/components/hoje/previa-das-pendencias";
import { formatarDataDeHoje } from "@/lib/domain/dia";
import { listarTarefasDeHoje } from "@/lib/domain/tarefas";
import {
  DATA_DE_HOJE,
  LISTA_DE_HOJE_COM_PENDENCIAS,
  lerEstadoDePreview,
} from "@/lib/mocks/pendencias-para-hoje";
import { COOKIE_DO_APARELHO } from "./aparelho";

export default function HojePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Hoje</h1>
        <Suspense fallback={<DataDeHojeCarregando />}>
          <DataDoServidor searchParams={searchParams} />
        </Suspense>
      </header>
      <Suspense fallback={<ListaCarregando />}>
        <ListaDeHojeDoAparelho searchParams={searchParams} />
      </Suspense>
      <AvisoDoAparelho />
    </>
  );
}

async function DataDoServidor({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Protótipo da #16: nos estados de preview, a data é a do exemplo (domingo, 29/11/2026).
  const estado = lerEstadoDePreview((await searchParams).estado);
  if (estado === "virada") return <DataDaPrevia />;
  if (estado) return <DataDeHoje data={DATA_DE_HOJE} />;

  await connection();
  return <DataDeHoje data={formatarDataDeHoje(new Date())} />;
}

async function ListaDeHojeDoAparelho({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Protótipo da #16: `?estado=` escolhe um estado de preview, em memória e sem banco
  // (veja src/lib/mocks/pendencias-para-hoje.ts). Sem ele, a lista é a real.
  const estado = lerEstadoDePreview((await searchParams).estado);
  if (estado === "carregando") return <ListaCarregando />;
  if (estado === "padrao") return <ListaDeHoje tarefas={LISTA_DE_HOJE_COM_PENDENCIAS} simulacao={{}} />;
  if (estado === "vazio") return <ListaDeHoje tarefas={[]} simulacao={{}} />;
  if (estado === "virada") return <PreviaDaVirada />;
  // O mesmo aviso do error.tsx: a passagem das pendências de ontem falhou e a lista não abriu.
  if (estado === "erro") return <ErroDaPrevia />;

  await connection();
  const aparelhoId = (await cookies()).get(COOKIE_DO_APARELHO)?.value ?? null;
  const tarefas = await listarTarefasDeHoje(await getDb(), aparelhoId, new Date());
  return <ListaDeHoje tarefas={tarefas} />;
}
