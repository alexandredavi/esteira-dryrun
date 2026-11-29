import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ConteudoDaPrivacidade,
  PrivacidadeCarregando,
  PrivacidadeComErro,
} from "@/components/privacidade/conteudo-da-privacidade";
import { lerEstadoDaPrivacidade } from "@/lib/mocks/privacidade";

export const metadata: Metadata = {
  title: "Privacidade · Pauta",
  description: "Como o Pauta trata seus dados: sem conta, sem dado pessoal e sem o texto das tarefas nas métricas.",
};

export default function PrivacidadePage({ searchParams }: PageProps<"/privacidade">) {
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Privacidade</h1>
        <p className="text-sm text-muted-foreground tabular-nums">Atualizada em 28/11/2026</p>
      </header>
      <Suspense fallback={<PrivacidadeCarregando />}>
        <Conteudo searchParams={searchParams} />
      </Suspense>
      <Separator />
      <Link href="/" className={buttonVariants({ className: "h-11 self-start px-4" })}>
        Voltar para hoje
      </Link>
    </>
  );
}

async function Conteudo({ searchParams }: Pick<PageProps<"/privacidade">, "searchParams">) {
  const estado = lerEstadoDaPrivacidade((await searchParams).estado);
  if (estado === "carregando") return <PrivacidadeCarregando />;
  if (estado === "erro") return <PrivacidadeComErro />;
  return <ConteudoDaPrivacidade />;
}
