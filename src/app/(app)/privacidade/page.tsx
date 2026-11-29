import type { Metadata } from "next";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ConteudoDaPrivacidade } from "@/components/privacidade/conteudo-da-privacidade";

export const metadata: Metadata = {
  title: "Privacidade · Pauta",
  description: "Como o Pauta trata seus dados: sem conta, sem dado pessoal e sem o texto das tarefas nas métricas.",
};

export default function PrivacidadePage() {
  return (
    <>
      <header className="flex flex-col gap-1">
        <h1 className="font-heading text-3xl font-semibold tracking-tight">Privacidade</h1>
        <p className="text-sm text-muted-foreground tabular-nums">Atualizada em 28/11/2026</p>
      </header>
      <ConteudoDaPrivacidade />
      <Separator />
      <Link href="/" className={buttonVariants({ className: "h-11 self-start px-4" })}>
        Voltar para hoje
      </Link>
    </>
  );
}
