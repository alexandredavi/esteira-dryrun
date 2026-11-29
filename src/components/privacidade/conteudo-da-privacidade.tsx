import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

/** Os únicos eventos que o Pauta conta (RNF de privacidade do PRD). Nenhum leva o texto da tarefa. */
const EVENTOS_ANONIMOS = [
  { nome: "Primeiro acesso", quando: "O Pauta abriu pela primeira vez neste navegador." },
  { nome: "Tarefa criada", quando: "Uma tarefa foi anotada. O texto dela não vai junto." },
  { nome: "Tarefa concluída", quando: "Uma tarefa foi marcada como feita. O texto dela não vai junto." },
] as const;

/** Texto fixo da página de privacidade (#10): o que é e o que não é coletado (AC-10.2). */
export function ConteudoDaPrivacidade() {
  return (
    <div className="flex flex-col gap-6">
      <p className="text-base">
        O Pauta funciona sem conta. Ele não sabe quem você é, e o que você anota não vira estatística.
      </p>

      <section aria-labelledby="nao-pede" className="flex flex-col gap-2">
        <h2 id="nao-pede" className="text-xl font-medium">
          O que o Pauta não pede
        </h2>
        <p className="text-base">
          Nenhum dado pessoal é pedido nem coletado: nada de nome, e-mail, telefone, senha ou localização. Como não
          existe cadastro, não há dado pessoal para guardar.
        </p>
      </section>

      <section aria-labelledby="fica-guardado" className="flex flex-col gap-2">
        <h2 id="fica-guardado" className="text-xl font-medium">
          O que fica guardado
        </h2>
        <p className="text-base">
          O texto das suas tarefas, para a lista abrir igual quando você voltar. A lista fica ligada a um código
          aleatório, criado quando você anota a primeira tarefa e guardado num cookie do próprio Pauta. Esse código
          não diz quem você é.
        </p>
        <p className="text-sm text-muted-foreground">
          Se você limpar os dados do navegador, o código é apagado e esta lista não abre mais aqui.
        </p>
      </section>

      <section aria-labelledby="o-que-conta" className="flex flex-col gap-2">
        <h2 id="o-que-conta" className="text-xl font-medium">
          O que o Pauta conta
        </h2>
        <p className="text-base">
          Para saber se o app ajuda no seu dia, o Pauta conta só três eventos anônimos por aparelho:
        </p>
        <dl className="flex flex-col gap-2 border-l-2 border-border pl-4">
          {EVENTOS_ANONIMOS.map((evento) => (
            <div key={evento.nome}>
              <dt className="text-base font-medium">{evento.nome}</dt>
              <dd className="text-sm text-muted-foreground">{evento.quando}</dd>
            </div>
          ))}
        </dl>
        <p className="text-base">
          O texto das tarefas nunca entra nessas contagens. Não há cookies de anúncio, de redes sociais ou de outras
          empresas.
        </p>
      </section>
    </div>
  );
}

export function PrivacidadeCarregando() {
  return (
    <div aria-busy="true" aria-label="Carregando a página de privacidade" className="flex flex-col gap-6">
      <Skeleton className="h-6 w-full" />
      {[0, 1, 2].map((secao) => (
        <div key={secao} className="flex flex-col gap-2">
          <Skeleton className="h-7 w-1/2" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-5 w-5/6" />
        </div>
      ))}
    </div>
  );
}

export function PrivacidadeComErro() {
  return (
    <Alert variant="destructive" className="gap-2">
      <AlertTitle>Não deu para abrir esta página.</AlertTitle>
      <AlertDescription>Tente de novo em instantes. Sua lista de hoje continua como estava.</AlertDescription>
      {/* Fora do AlertDescription: lá dentro todo <a> vira link sublinhado e perde a forma de botão. */}
      <Link href="/privacidade" className={buttonVariants({ variant: "secondary", className: "h-11 justify-self-start px-4" })}>
        Tentar de novo
      </Link>
    </Alert>
  );
}
