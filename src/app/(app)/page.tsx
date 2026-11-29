import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getDb } from "@/db";
import { AvisoDoAparelho } from "@/components/hoje/aviso-do-aparelho";
import { DataDeHoje, DataDeHojeCarregando } from "@/components/hoje/data-de-hoje";
import { ListaCarregando, ListaDeHoje } from "@/components/hoje/lista-de-hoje";
import { formatarDataDeHoje } from "@/lib/domain/dia";
import { listarTarefasDeHoje } from "@/lib/domain/tarefas";
import { lerEstadoDePreview, TAREFAS_DE_EXEMPLO } from "@/lib/mocks/progresso-do-dia";
import { COOKIE_DO_APARELHO } from "./aparelho";

export default function HojePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Hoje</h1>
        <Suspense fallback={<DataDeHojeCarregando />}>
          <DataDoServidor />
        </Suspense>
      </header>
      <Suspense fallback={<ListaCarregando />}>
        <ListaDeHojeDoAparelho searchParams={searchParams} />
      </Suspense>
      <AvisoDoAparelho />
    </>
  );
}

async function DataDoServidor() {
  await connection();
  return <DataDeHoje data={formatarDataDeHoje(new Date())} />;
}

async function ListaDeHojeDoAparelho({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  // Protótipo da #15: `?estado=` escolhe um estado de preview. Padrão, vazio e erro rodam em memória, sem banco,
  // e são os únicos que mostram o progresso do dia (veja src/lib/mocks/progresso-do-dia.ts).
  const estado = lerEstadoDePreview((await searchParams).estado);
  if (estado === "carregando") return <ListaCarregando />;
  if (estado === "padrao") return <ListaDeHoje tarefas={TAREFAS_DE_EXEMPLO} simulacao="memoria" />;
  if (estado === "vazio") return <ListaDeHoje tarefas={[]} simulacao="memoria" />;
  if (estado === "erro") return <ListaDeHoje tarefas={TAREFAS_DE_EXEMPLO} simulacao="falha" />;

  await connection();
  const aparelhoId = (await cookies()).get(COOKIE_DO_APARELHO)?.value ?? null;
  const tarefas = await listarTarefasDeHoje(await getDb(), aparelhoId, new Date());
  return <ListaDeHoje tarefas={tarefas} />;
}
