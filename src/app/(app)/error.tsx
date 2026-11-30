"use client";

import { AvisoDoAparelho } from "@/components/hoje/aviso-do-aparelho";
import { ErroDaLista } from "@/components/hoje/erro-da-lista";

export default function ErroDaListaDeHoje({ retry }: { error: unknown; retry: () => void }) {
  return (
    <>
      <ErroDaLista aoTentarDeNovo={() => retry()} />
      <AvisoDoAparelho />
    </>
  );
}
