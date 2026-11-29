---
issue: 13
epic: 5
slug: remover-tarefa
status: design
---

# #13 — Remover uma tarefa com opção de desfazer

> Épico: #5 Anotar e ajustar tarefas do dia · Gerado por `/esteira:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional sobrecarregada, **quero** remover uma tarefa que não faz mais sentido e poder desfazer se errar, **para** que a lista mostre só o que importa, sem medo de apagar por engano.

### Contexto

CAP-2: remover uma tarefa pode ser desfeito por alguns segundos e depois é definitivo.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-13.1 — Remove uma tarefa

```gherkin
Cenário: Remove uma tarefa
  Dado que tenho a tarefa Comprar café
  Quando removo Comprar café
  Então Comprar café some da lista de hoje
  E vejo a opção de desfazer
```

#### AC-13.2 — Desfaz a remoção

```gherkin
Cenário: Desfaz a remoção
  Dado que acabei de remover a tarefa Comprar café
  Quando escolho desfazer
  Então Comprar café volta para o mesmo lugar da lista
```

#### AC-13.3 — Remoção vira definitiva depois do prazo

```gherkin
Cenário: Remoção vira definitiva depois do prazo
  Dado que removi a tarefa Comprar café
  Quando o prazo para desfazer termina
  Então a opção de desfazer some
  E Comprar café não aparece ao abrir o Pauta de novo
```

#### AC-13.4 — Remover a última tarefa volta ao estado vazio

```gherkin
Cenário: Remover a última tarefa volta ao estado vazio
  Dado que Comprar café é a única tarefa de hoje
  Quando removo Comprar café
  Então vejo o campo para anotar e a frase de orientação da lista vazia
```

### Fora de escopo

- Lixeira ou recuperar tarefas removidas depois do prazo de desfazer
- Remover várias tarefas de uma vez

## Design

> Plano confirmado pela pessoa responsável antes da construção: aviso (toast) com Desfazer por 5 s, como o DS recomenda.

### Rotas
- `/` (Hoje) — a mesma tela da #8, #11 e #12. Cada tarefa ganha, à direita do lápis, um botão com uma **lixeira** (`ghost`, ícone em `muted-foreground`, nome acessível "Remover “…”" e tooltip "Remover"). Não há confirmação: ao tocar, a tarefa some na hora e aparece embaixo, no centro, o aviso **"“Comprar café” saiu da lista."** com o botão **Desfazer**. O prazo para desfazer é de **5 s**. Desfazer devolve a tarefa ao mesmo lugar. Quando o prazo acaba, o aviso some e a remoção é definitiva. Arrastar o aviso para fora também torna a remoção definitiva na hora. O foco vai para a lixeira da tarefa seguinte (ou da anterior); sem nenhuma tarefa, vai para o campo de anotar. Depois de Desfazer, o foco volta para a lixeira da tarefa restaurada. Sem `?estado=`, a lista, o anotar e o corrigir são os reais; a **remoção vale só nesta aba** (ainda não há action de remover).

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-13.1 | `/?estado=padrao` | Toque na **lixeira** de "Comprar café": a tarefa some da lista e aparece "“Comprar café” saiu da lista." com o botão **Desfazer**. |
| AC-13.2 | `/?estado=padrao` | Remova "Comprar café" e toque em **Desfazer** em até 5 s: a tarefa volta para a segunda posição, entre "Mandar o relatório…" e "Remarcar o dentista…". |
| AC-13.3 | `/?estado=padrao` | Remova "Comprar café" e espere 5 s: o aviso e o Desfazer somem. Recarregue a página: "Comprar café" não volta (a remoção fica guardada nesta aba; feche a aba ou abra outra para recomeçar com a lista de exemplo). |
| AC-13.4 | `/?estado=vazio` | Anote "Comprar café" e toque na lixeira dela: aparece o campo para anotar e "Nada para hoje ainda. Anote a primeira tarefa.", com o foco no campo. O Desfazer continua disponível no aviso. |

### Estados
| Estado | URL |
|---|---|
| Real (dados do aparelho; anotar e corrigir reais; a remoção vale só nesta aba) | `/` |
| Padrão (lista de exemplo em memória, com "Comprar café") | `/?estado=padrao` |
| Vazio (lista em memória que começa sem tarefas; anote e remova sem banco) | `/?estado=vazio` |
| Carregando | `/?estado=carregando` |
| Erro ao remover (lista de exemplo; toda remoção falha quando o prazo acaba) | `/?estado=erro` |

O erro desta story é o de **tornar a remoção definitiva**: a tarefa some e o Desfazer funciona normalmente. Quando o prazo acaba e o servidor recusa, a tarefa volta para o mesmo lugar com a mensagem "Não deu para remover “Comprar café”. Ela voltou para a lista; tente de novo." numa linha só dela, embaixo do texto (`role="alert"`, `text-destructive`). Remover de novo tira a mensagem. O erro de abrir a lista continua no `src/app/(app)/error.tsx` (#8).

### Componentes do DS
`Button` (`ghost` + `size="icon"` com o ícone `Trash2` para Remover, o mesmo formato do lápis da #12), `Tooltip` "Remover" (o DS pede Tooltip para ícone sem texto) e `Sonner` (toast) para o aviso com Desfazer, como o DS indica na tabela de componentes. O `Toaster` passa a ficar montado em `src/app/(app)/layout.tsx`, embaixo e no centro (perto do polegar no celular). O botão Desfazer do aviso usa as cores do `secondary` (o padrão do Sonner é um botão escuro que competia com o Anotar). Novos: nenhum. Mudam `src/components/hoje/item-da-tarefa.tsx` (botão Remover e a mensagem de falha), `src/components/hoje/lista-de-hoje.tsx` (remoção, prazo, desfazer, foco e a prop `simulacao` do protótipo), `src/app/(app)/page.tsx` (seletor `?estado=`) e `src/app/(app)/layout.tsx` (`Toaster`).

### Mocks
`src/lib/mocks/remover-tarefa.ts` — o seletor `?estado=`, as 5 tarefas de exemplo (com "Comprar café" na segunda posição), o prazo de 5 s, a mensagem de falha simulada e a chave do `sessionStorage`. `ListaDeHoje` ganhou a prop `simulacao` (`"memoria"` anota, corrige e remove só na aba; `"falha"` faz toda remoção falhar quando o prazo acaba). A remoção, em todos os modos, é um estado local: as tarefas pendentes ficam escondidas pelo prazo, e as definitivas vão para o `sessionStorage` da aba, para o AC-13.3 aparecer ao recarregar. Nada vai para o banco. O /esteira:dev troca por dados reais.

### Autocrítica visual
Capturas em `.esteira/capturas/rodada-1` e `rodada-2` (`/`, padrão, vazio, carregando e erro; desktop e celular), sem erro de console nem HTTP. O aviso, o desfazer, o prazo, o foco e a falha só aparecem depois de interagir, então foram conferidos no navegador com o build de produção, no desktop e no celular (375 px): AC-13.1 a 13.4 e o `?estado=erro` passaram.
- Aviso — o botão **Desfazer** saía preto (estilo padrão do Sonner, fora dos tokens) e virava um segundo botão forte na tela, competindo com o Anotar (G8) → passou a usar `secondary` e o raio do DS.
- `?estado=vazio` — a tarefa anotada em memória aparecia duas vezes por um instante (a otimista e a da memória) → a entrada na memória foi para dentro da transição.
- Nenhum clichê G1–G17. Uma ação principal na tela (Anotar, a única em `default`). A lixeira é neutra como o lápis, e só fica vermelha no hover, para a lista continuar calma com cinco tarefas (princípio "Uma cor de destaque"). Sem `Dialog` de confirmação: o DS prefere desfazer.
- Mantido de propósito: `size-11` nos botões da linha (alvo de toque de 44px do DS, igual à #12), apesar do "botões no tamanho padrão" do README do DS. Fica como sugestão de revisão do DS, como já registrado na #12.

### Decisões para a spec técnica
- **Quando apagar no servidor.** O protótipo esconde a tarefa durante o prazo e só "apaga" quando ele acaba, então Desfazer não chama o servidor. A alternativa (apagar na hora e Desfazer recriar) muda o id e a ordem. A spec decide, e decide o que acontece se a pessoa fechar a aba durante o prazo (no protótipo, a tarefa não é removida).
- **Prazo de 5 s.** O aviso não pausa com o mouse em cima: o prazo é um `setTimeout` próprio, para valer igual no toque e no mouse. A spec confirma o valor.
- **Recarregar a página.** As remoções guardadas no `sessionStorage` só são aplicadas depois da hidratação, então a tarefa removida aparece por um instante ao recarregar. Com o dado real, ela já não vem do servidor.
- **Remover uma tarefa que ainda está entrando** (id `otimista-…`): a lixeira fica desabilitada nesse instante, como o lápis da #12.
- **Remover a tarefa que está em edição:** a lixeira só aparece fora do modo de correção, então não há conflito.

## Técnica

<!-- Preenchido por /esteira:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
