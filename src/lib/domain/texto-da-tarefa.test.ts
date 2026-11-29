import { describe, expect, it } from "vitest";
import { ERRO_TAREFA_LONGA, ERRO_TAREFA_VAZIA, normalizarTexto } from "./texto-da-tarefa";

describe("normalizarTexto", () => {
  it("tira os espaços das pontas", () => {
    expect(normalizarTexto("  Ligar para o contador  ")).toEqual({ ok: true, valor: "Ligar para o contador" });
  });

  it("recusa texto vazio ou só com espaços", () => {
    expect(normalizarTexto("")).toEqual({ ok: false, erro: ERRO_TAREFA_VAZIA });
    expect(normalizarTexto("   ")).toEqual({ ok: false, erro: ERRO_TAREFA_VAZIA });
  });

  it("aceita 200 caracteres e recusa 201", () => {
    expect(normalizarTexto("a".repeat(200))).toEqual({ ok: true, valor: "a".repeat(200) });
    expect(normalizarTexto("a".repeat(201))).toEqual({ ok: false, erro: ERRO_TAREFA_LONGA });
  });
});
