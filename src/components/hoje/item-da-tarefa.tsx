"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Pencil, Trash2 } from "lucide-react";
import {
  ERRO_CORRECAO_VAZIA,
  ERRO_TAREFA_LONGA,
  normalizarTexto,
  TAMANHO_MAXIMO_DA_TAREFA,
} from "@/lib/domain/texto-da-tarefa";
import { cn } from "@/lib/utils";

/** O contador aparece só perto do limite, como no campo de anotar (#11). */
const CONTADOR_A_PARTIR_DE = 170;

type Props = {
  texto: string;
  editando: boolean;
  /** A tarefa ainda está sendo anotada (id provisório): não há o que corrigir no servidor. */
  desabilitado?: boolean;
  /** Mensagem de uma correção que o servidor recusou. Ela reabre a edição com o texto que a pessoa tentou. */
  falha: { mensagem: string; tentativa: string } | null;
  aoEditar: () => void;
  aoCancelar: () => void;
  aoSalvar: (novoTexto: string) => void;
  /** Tira a tarefa da lista, com a opção de desfazer por alguns segundos. */
  aoRemover: () => void;
  /** Mensagem de uma remoção ou marcação que o servidor recusou: a tarefa voltou para onde estava. */
  aviso?: string | null;
  /** Identifica os botões desta linha, para a lista mover o foco depois de remover ou marcar. */
  idDaTarefa: string;
  /** Protótipo da #14: a tarefa está feita (vai para baixo das pendentes, atenuada). */
  feita: boolean;
  /** Protótipo da #14: marca ou desmarca a tarefa (o mesmo gesto). */
  aoAlternar: () => void;
};

export function ItemDaTarefa({
  texto,
  editando,
  desabilitado,
  falha,
  aoEditar,
  aoCancelar,
  aoSalvar,
  aoRemover,
  aviso,
  idDaTarefa,
  feita,
  aoAlternar,
}: Props) {
  const botaoEditar = useRef<HTMLButtonElement>(null);
  const estavaEditando = useRef(false);

  // Ao sair da edição (salvar ou cancelar), o foco volta para o botão Editar da mesma tarefa.
  useEffect(() => {
    if (estavaEditando.current && !editando) botaoEditar.current?.focus();
    estavaEditando.current = editando;
  }, [editando]);

  return (
    <li className="flex min-h-11 flex-wrap items-center gap-x-2 border-b py-2 text-base last:border-b-0">
      {editando ? (
        <FormularioDeCorrecao
          textoAtual={texto}
          inicial={falha?.tentativa ?? texto}
          falha={falha?.mensagem ?? null}
          aoCancelar={aoCancelar}
          aoSalvar={aoSalvar}
        />
      ) : (
        <>
          {/* A caixa é o único elemento em primária na linha quando a tarefa está feita (o "check" do DS).
              Ela tem 20px, mas a área de toque vai a 44px pelo after: do componente. Sem texto próprio:
              o texto do item continua sendo só o da tarefa (os testes da #11 e #12 leem o item inteiro). */}
          <span className="-ml-3 flex size-11 shrink-0 items-center justify-center">
            <Checkbox
              checked={feita}
              onCheckedChange={aoAlternar}
              disabled={desabilitado}
              data-concluir={idDaTarefa}
              aria-label={`Marcar “${texto}” como feita`}
              className="size-5 rounded-md border-muted-foreground/60 after:-inset-3"
            />
          </span>
          {/* Uma tarefa de 200 caracteres sem espaço quebra a linha em vez de vazar no celular.
              Feita: atenuada e riscada, sem animação (AC-14.3). */}
          <span
            className={cn("min-w-0 flex-1 wrap-break-word", feita && "text-muted-foreground line-through")}
          >
            {texto}
          </span>
          {/* Ícone sem texto: o texto do item continua sendo só o da tarefa (leitores de tela e os testes da #11
              leem o item inteiro). O nome vem do aria-label e o Tooltip explica o ícone, como pede o DS. */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  ref={botaoEditar}
                  variant="ghost"
                  size="icon"
                  onClick={aoEditar}
                  disabled={desabilitado}
                  aria-label={`Corrigir “${texto}”`}
                  className="size-11 shrink-0 text-muted-foreground"
                >
                  <Pencil aria-hidden="true" />
                </Button>
              }
            />
            <TooltipContent>Corrigir</TooltipContent>
          </Tooltip>
          {/* Remover fica neutro como o lápis: a cor de destaque é só do Anotar. Não pede confirmação:
              o desfazer do aviso cobre o engano (o DS prefere desfazer a Dialog). */}
          <Tooltip>
            <TooltipTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={aoRemover}
                  disabled={desabilitado}
                  data-remover={idDaTarefa}
                  aria-label={`Remover “${texto}”`}
                  className="-ml-2 size-11 shrink-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 aria-hidden="true" />
                </Button>
              }
            />
            <TooltipContent>Remover</TooltipContent>
          </Tooltip>
          {aviso ? (
            <p role="alert" className="basis-full pb-1 text-sm text-destructive">
              {aviso}
            </p>
          ) : null}
        </>
      )}
    </li>
  );
}

function FormularioDeCorrecao({
  textoAtual,
  inicial,
  falha,
  aoCancelar,
  aoSalvar,
}: {
  textoAtual: string;
  inicial: string;
  falha: string | null;
  aoCancelar: () => void;
  aoSalvar: (novoTexto: string) => void;
}) {
  const [rascunho, setRascunho] = useState(inicial);
  const [erro, setErro] = useState<string | null>(falha);
  const campo = useRef<HTMLInputElement>(null);
  const campoId = useId();
  const erroId = useId();
  const contadorId = useId();

  const tamanho = rascunho.trim().length;
  const passouDoLimite = tamanho > TAMANHO_MAXIMO_DA_TAREFA;
  const mostrarContador = tamanho >= CONTADOR_A_PARTIR_DE;
  const descricao = [erro ? erroId : null, mostrarContador ? contadorId : null].filter(Boolean).join(" ") || undefined;

  // O campo abre com o foco e o texto selecionado: dá para reescrever direto ou ajustar uma palavra.
  // Depois de uma falha, o cursor vai para o fim: o texto é o que a pessoa tentou, e digitar não pode apagá-lo.
  const abriuDepoisDeFalha = useRef(falha !== null);
  useEffect(() => {
    const elemento = campo.current;
    if (!elemento) return;
    elemento.focus();
    if (abriuDepoisDeFalha.current) elemento.setSelectionRange(elemento.value.length, elemento.value.length);
    else elemento.select();
  }, []);

  function mudar(valor: string) {
    setRascunho(valor);
    if (erro && valor.trim().length > 0 && valor.trim().length <= TAMANHO_MAXIMO_DA_TAREFA) setErro(null);
  }

  function confirmar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const normalizado = normalizarTexto(rascunho);
    if (!normalizado.ok) {
      // AC-12.3: sem texto, nada muda na tarefa. Acima de 200, a mesma regra de anotar.
      setErro(normalizado.erro === ERRO_TAREFA_LONGA ? ERRO_TAREFA_LONGA : ERRO_CORRECAO_VAZIA);
      campo.current?.focus();
      return;
    }
    // Confirmar sem mudar nada é o mesmo que cancelar.
    if (normalizado.valor === textoAtual) {
      aoCancelar();
      return;
    }
    aoSalvar(normalizado.valor);
  }

  return (
    <form
      onSubmit={confirmar}
      onKeyDown={(evento) => {
        // AC-12.2: Esc cancela, como o botão Cancelar.
        if (evento.key === "Escape") {
          evento.preventDefault();
          aoCancelar();
        }
      }}
      className="flex w-full flex-col gap-2"
    >
      <Label htmlFor={campoId} className="sr-only">
        Corrigir a tarefa “{textoAtual}”
      </Label>
      <Input
        ref={campo}
        id={campoId}
        value={rascunho}
        onChange={(evento) => mudar(evento.target.value)}
        autoComplete="off"
        aria-invalid={erro || passouDoLimite ? true : undefined}
        aria-describedby={descricao}
        className="h-11"
      />
      {/* As mensagens ficam numa linha só delas: no celular, ao lado dos botões, elas quebravam em 3 linhas. */}
      {erro || mostrarContador ? (
        <div className="flex items-start justify-between gap-4">
          {erro ? (
            <p id={erroId} role="alert" className="text-sm text-destructive">
              {erro}
            </p>
          ) : (
            <span />
          )}
          {mostrarContador ? (
            <p
              id={contadorId}
              className={cn(
                "shrink-0 text-xs tabular-nums",
                passouDoLimite ? "text-destructive" : "text-muted-foreground",
              )}
            >
              {tamanho} de {TAMANHO_MAXIMO_DA_TAREFA}
            </p>
          ) : null}
        </div>
      ) : null}
      <div className="flex justify-end">
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={aoCancelar} className="h-11 px-3">
            Cancelar
          </Button>
          <Button type="submit" variant="secondary" className="h-11 px-4">
            Salvar
          </Button>
        </div>
      </div>
    </form>
  );
}
