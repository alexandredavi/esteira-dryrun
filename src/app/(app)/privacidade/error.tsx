"use client";

import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";

export default function ErroDaPrivacidade({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <Alert variant="destructive" className="gap-2">
        <AlertTitle>Não deu para abrir esta página.</AlertTitle>
        <AlertDescription>Tente de novo em instantes. Sua lista de hoje continua como estava.</AlertDescription>
        {/* Fora do AlertDescription: lá dentro todo <a> vira link sublinhado e perde a forma de botão. */}
        <Button variant="secondary" className="h-11 justify-self-start px-4" onClick={() => retry()}>
          Tentar de novo
        </Button>
      </Alert>
      <Link href="/" className={buttonVariants({ className: "h-11 self-start px-4" })}>
        Voltar para hoje
      </Link>
    </>
  );
}
