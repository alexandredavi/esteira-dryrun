import { Suspense } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { getDb } from "@/db";
import { AvisoDoAparelho } from "@/components/hoje/aviso-do-aparelho";
import { DataDeHoje, DataDeHojeCarregando } from "@/components/hoje/data-de-hoje";
import { ListaCarregando, ListaDeHoje } from "@/components/hoje/lista-de-hoje";
import { formatarDataDeHoje } from "@/lib/domain/dia";
import { listarTarefasDeHoje } from "@/lib/domain/tarefas";
import { FEITAS_DE_EXEMPLO, lerEstadoDePreview, TAREFAS_DE_EXEMPLO } from "@/lib/mocks/concluir-tarefa";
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
  // Protótipo da #14: `?estado=` escolhe um estado de preview. Padrão, vazio e erro rodam em memória, sem banco.
  const estado = lerEstadoDePreview((await searchParams).estado);
  if (estado === "carregando") return <ListaCarregando />;
  if (estado === "padrao") {
    return <ListaDeHoje tarefas={TAREFAS_DE_EXEMPLO} feitasIniciais={FEITAS_DE_EXEMPLO} simulacao="memoria" />;
  }
  if (estado === "vazio") return <ListaDeHoje tarefas={[]} simulacao="memoria" />;
  if (estado === "erro") {
    return <ListaDeHoje tarefas={TAREFAS_DE_EXEMPLO} feitasIniciais={FEITAS_DE_EXEMPLO} simulacao="falha" />;
  }

  await connection();
  const aparelhoId = (await cookies()).get(COOKIE_DO_APARELHO)?.value ?? null;
  const tarefas = await listarTarefasDeHoje(await getDb(), aparelhoId, new Date());
  return <ListaDeHoje tarefas={tarefas} />;
}
