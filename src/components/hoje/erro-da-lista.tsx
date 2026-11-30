"use client";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

/** A lista não abriu (o error.tsx da rota usa este aviso; a prévia `?estado=erro` da #16 também). */
export function ErroDaLista({ aoTentarDeNovo }: { aoTentarDeNovo: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertTitle>Não deu para abrir sua lista.</AlertTitle>
      <AlertDescription className="flex flex-col items-start gap-4">
        <p>Suas tarefas continuam guardadas neste aparelho. Tente de novo.</p>
        <Button variant="outline" onClick={aoTentarDeNovo}>
          Tentar de novo
        </Button>
      </AlertDescription>
    </Alert>
  );
}
