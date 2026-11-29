import { describe, expect, it } from "vitest";
import { contarProgresso } from "./progresso";

const pendente = (id: string) => ({ id, feitaEm: null });
const feita = (id: string) => ({ id, feitaEm: "2026-11-29T11:48:09.000Z" });

describe("contarProgresso", () => {
  it("conta 3 tarefas com 1 feita", () => {
    expect(contarProgresso([pendente("a"), feita("b"), pendente("c")])).toEqual({ feitas: 1, total: 3 });
  });

  it("marcar outra tarefa muda as feitas e mantém o total", () => {
    expect(contarProgresso([feita("a"), feita("b"), pendente("c")])).toEqual({ feitas: 2, total: 3 });
  });

  it("uma tarefa pendente a mais muda só o total", () => {
    expect(contarProgresso([feita("a"), feita("b"), pendente("c"), pendente("otimista-1")])).toEqual({
      feitas: 2,
      total: 4,
    });
  });

  it("lista vazia devolve zero de zero", () => {
    expect(contarProgresso([])).toEqual({ feitas: 0, total: 0 });
  });

  it("usa a marcação informada pela tela no lugar de feitaEm", () => {
    const tarefas = [pendente("a"), feita("b")];
    expect(contarProgresso(tarefas, (t) => t.id === "a")).toEqual({ feitas: 1, total: 2 });
  });
});
