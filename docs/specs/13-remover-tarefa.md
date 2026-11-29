---
issue: 13
epic: 5
slug: remover-tarefa
status: spec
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

### Visão geral
Remover é a primeira **exclusão** do produto. O banco não muda: nenhuma tabela ou coluna nova, e sem migração. Entram a função de domínio `removerTarefa`, que apaga a tarefa num único `DELETE` restrito ao aparelho dono, e a server action `remover(id)`. O desfazer fica **só na tela**: ao remover, a tarefa some da lista e um aviso (Sonner) com Desfazer fica 5 s; o servidor só é chamado quando o prazo acaba. Desfazer, portanto, não chama o servidor e a tarefa volta com o mesmo `id` e `criada_em`, no mesmo lugar. O seletor `?estado=` e o mock saem.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `tarefas` (existente) | todas | — | Sem mudança de schema. Remover é `DELETE`; a tarefa não tem lixeira (fora de escopo) |
| `aparelhos` (existente) | — | — | Sem mudança. O aparelho continua existindo com zero tarefas |

Sem migração nesta story.

### Regras de negócio
- `removerTarefa(db, aparelhoId, tarefaId)` em `src/lib/domain/tarefas.ts` — faz **um único `DELETE FROM tarefas WHERE id = … AND aparelho_id = … RETURNING id`** (sem transação) e devolve `{ ok: true, valor: { id } }`. Se nenhuma linha casar (id inexistente, de outro aparelho, já removida ou não UUID), devolve `{ ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA }` ("Não encontramos essa tarefa."), sem lançar e sem tocar em tarefa de outro aparelho. Aparelho inválido lança, como em `corrigirTarefa`. (AC-13.3)
- `listarTarefasDeHoje(db, aparelhoId, agora)` em `src/lib/domain/tarefas.ts` — sem mudança: depois do `DELETE` a tarefa não vem mais, então não aparece ao abrir o Pauta de novo; e a lista vazia volta ao estado vazio. (AC-13.3, AC-13.4)
- Comportamento da tela em `src/components/hoje/lista-de-hoje.tsx` (tela, não domínio) — remover esconde a tarefa na hora e mostra o aviso com Desfazer; Desfazer cancela o prazo e devolve a tarefa à posição de antes sem chamar o servidor; passados 5 s, a tela chama `remover`. (AC-13.1, AC-13.2, AC-13.3)
- Comportamento da lista vazia em `src/components/hoje/lista-de-hoje.tsx` (tela, não domínio) — sem tarefas visíveis, a tela mostra o campo e "Nada para hoje ainda. Anote a primeira tarefa.", com o foco no campo; o Desfazer segue no aviso. (AC-13.4)

### Contratos
- **Leitura:** sem mudança. `src/app/(app)/page.tsx` volta ao formato da #11 e da #12 (sem `searchParams`): `ListaDeHojeDoAparelho` dentro do `<Suspense>` chama `listarTarefasDeHoje(await getDb(), aparelhoId, new Date())` e passa `tarefas` para `ListaDeHoje`.
- **Server action** `remover(id)` em `src/app/(app)/actions.ts` → `{ ok: true } | { ok: false, erro }` (tipo `ResultadoDeRemover`). Lê o cookie do aparelho; **sem cookie válido não cria aparelho nem cookie** e devolve "Não encontramos essa tarefa.". Chama `removerTarefa`, converte o `Resultado`, pega a falha do banco com `try/catch` (log sem o texto da pessoa) e termina com `refresh()`. Erros: "Não encontramos essa tarefa." · "Não deu para remover agora. Tente de novo." (falha do banco). A tela mostra no lugar a mensagem do protótipo, "Não deu para remover “…”. Ela voltou para a lista; tente de novo.", com o texto da tarefa.
- **Tela:** `ListaDeHoje({ tarefas })` perde a prop `simulacao`. Cada remoção pendente é um `id` num conjunto de **escondidas** (estado local da tela, derivado por cima de `tarefas`): a tarefa fica escondida mesmo que um `refresh()` de outra action (anotar, corrigir) traga a lista do servidor, que ainda a tem durante o prazo. O prazo é um `setTimeout` de 5 s por tarefa (valor fixo `PRAZO_PARA_DESFAZER_MS` na tela, não no domínio). Quando o prazo acaba, ou o aviso é arrastado para fora, a tela chama `remover(id)` em `startTransition`, dentro de `try/catch`. Sucesso: o id sai das escondidas (a lista do servidor já não o traz). Falha (`{ ok: false }` ou rejeição): o id sai das escondidas, a tarefa volta ao mesmo lugar (a ordem é a de `criadaEm`, intacta) e a mensagem aparece na linha (`role="alert"`, `text-destructive`); remover de novo tira a mensagem. Rejeição (rede) usa "Não deu para remover “…”. Confira a conexão; ela voltou para a lista.".
- A lixeira fica `disabled` enquanto o id é `otimista-…`, como o lápis da #12. O `Toaster` do Sonner fica montado em `src/app/(app)/layout.tsx`, embaixo e no centro.

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `lerEstadoDePreview` e `?estado=` (`padrao`, `vazio`, `carregando`, `erro`) | Removidos. A página não lê `searchParams` |
| `?estado=padrao` (`TAREFAS_DE_EXEMPLO`) e `?estado=vazio` | Removidos. O teste anota "Comprar café" pela UI |
| `?estado=carregando` | Fallback do `<Suspense>` (`ListaCarregando`) |
| `?estado=erro` e `erroAoRemover` | A falha real da action; a mensagem com o texto da tarefa passa a ser montada na tela |
| `CHAVE_DAS_REMOVIDAS` e o `sessionStorage` | Removidos. A remoção definitiva é a do banco: a tarefa já não vem do servidor ao recarregar (some também o flash da tarefa removida na hidratação) |
| Prop `simulacao` e o estado em memória (`anotarEmMemoria`, `anotadasEmMemoria`) | Removidos. A tela sempre chama `anotar`, `corrigir` e `remover` |
| `PRAZO_PARA_DESFAZER_MS` | Constante na própria tela (`lista-de-hoje.tsx`) |
| `src/lib/mocks/remover-tarefa.ts` | Apagado |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Sem tarefas (inclusive depois de remover a última), "Nada para hoje ainda. Anote a primeira tarefa." (#8), com o foco no campo; o aviso de Desfazer continua visível |
| Carregando | Fallback do `<Suspense>`: `ListaCarregando` (#8). Remover não tem carregando próprio: a tarefa some na hora |
| Erro | Abrir a lista: `src/app/(app)/error.tsx` (#8), sem mudança. Remover: a tarefa volta com a mensagem da tela na linha (`role="alert"`); action rejeitada: mensagem de conexão, com a lista de pé |

### Plano de testes
| AC | Teste de aceite (`e2e/13-remover-tarefa.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-13.1 | `AC-13.1 — Remove uma tarefa`: anota "Comprar café"; clica em "Remover “Comprar café”"; o item some e aparece "“Comprar café” saiu da lista." com o botão "Desfazer" | Tarefa anotada pela UI; banco zerado antes de cada teste | — (a ação é só da tela até o prazo acabar; o `DELETE` é coberto no AC-13.3) |
| AC-13.2 | `AC-13.2 — Desfaz a remoção`: anota "Mandar o relatório", "Comprar café" e "Remarcar o dentista"; remove "Comprar café" e clica em "Desfazer"; os `listitem` têm `toHaveText` na ordem original; passa o prazo e recarrega e a ordem continua | Tarefas anotadas pela UI. O prazo é de **navegador**: `page.clock.install()` antes do `goto`, e `page.clock.fastForward(6000)` para provar que o desfazer cancelou o prazo | — (Desfazer não chama o servidor; o recarregar prova que nada foi apagado) |
| AC-13.3 | `AC-13.3 — Remoção vira definitiva depois do prazo`: anota "Comprar café"; remove; `page.clock.fastForward(5000)`; o aviso e o "Desfazer" somem; recarrega e "Comprar café" não volta | Tarefa anotada pela UI; `page.clock` só para o `setTimeout` do navegador, e a chamada da action usa a rede real | `describe("removerTarefa")`: apaga a tarefa e devolve o `id`; `listarTarefasDeHoje` já não a traz e mantém a ordem das outras; id inexistente, não UUID, já removido e **tarefa de outro aparelho** → `ERRO_TAREFA_NAO_ENCONTRADA` sem apagar a do outro; aparelho inválido lança |
| AC-13.4 | `AC-13.4 — Remover a última tarefa volta ao estado vazio`: anota "Comprar café" e remove; vê o campo de anotar, "Nada para hoje ainda. Anote a primeira tarefa." e o foco no campo | Tarefa anotada pela UI | `describe("removerTarefa")`: depois de apagar a única tarefa, `listarTarefasDeHoje` devolve `[]` |

Testes extras, sem ID de AC, no mesmo arquivo: `remover com a conexão caída devolve a tarefa à lista` (anota, `page.route` aborta os `POST`, remove e avança o relógio; a tarefa volta no mesmo lugar com a mensagem de falha) e `a lixeira fica desabilitada enquanto a tarefa ainda está sendo anotada`, quando der para observar. Nenhum teste de aceite depende de hora do servidor.

### Decisões e riscos
- **O servidor só apaga quando o prazo acaba; Desfazer não o chama** — segue o protótipo aprovado. Apagar na hora e recriar no Desfazer mudaria o `id` e o `criada_em`, e a tarefa não voltaria ao mesmo lugar (AC-13.2). O `DELETE` é um único comando, sem transação (o Neon via HTTP não tem `db.transaction()`).
- **Fechar ou recarregar a aba durante os 5 s mantém a tarefa (escolha do piloto)** — o `setTimeout` morre com a página e o servidor nunca recebeu a remoção, então a tarefa volta ao reabrir; é a opção segura (não apaga o que a pessoa pode não ter visto terminar) e igual ao protótipo; alternativa: apagar no servidor na hora e restaurar com o mesmo `id` e `criada_em` num `INSERT` no Desfazer, o que cria uma segunda escrita e deixa a remoção definitiva sem prazo.
- **Prazo de 5 s num `setTimeout` próprio, sem pausar com o mouse (escolha do piloto)** — valor confirmado do protótipo, igual no toque e no mouse; alternativa: o prazo do próprio Sonner, que pausa ao passar o mouse e deixaria o tempo do aviso diferente do tempo da remoção.
- **Remover tarefa já removida devolve `{ ok: false }` (escolha do piloto)** — segue o padrão de `docs/arquitetura.md` (nenhuma linha afetada vira `{ ok: false, erro }`), e a tela devolve a tarefa à lista com a mensagem; se foi removida em outra aba, o próximo `refresh()` a tira; alternativa: tratar como sucesso (remoção idempotente), o que esconderia um id ou aparelho errado.
- **Remoção de tarefa de dia anterior não é bloqueada no servidor** — `removerTarefa` não filtra por `dia`, como `corrigirTarefa` (#12), para não recusar uma remoção feita perto da virada do dia.
- **Várias remoções ao mesmo tempo** — cada uma tem o seu aviso e o seu prazo; a ordem de volta é sempre a de `criadaEm`, então desfazer qualquer uma devolve a tarefa ao seu lugar.
- **Duas abas** — vale a última gravação; sem controle de versão, aceitável para uma lista pessoal de um aparelho.
- **Novo padrão em `docs/arquitetura.md`** — "Desfazer com prazo na tela" (a escrita só vai ao servidor quando o prazo acaba) e "Exclusão de um registro" (um único `DELETE … WHERE id AND aparelho_id RETURNING`).
- **Seletor `?estado=`, mock e `sessionStorage` removidos** — como nas #9 a #12: os estados reais são cobertos pelos testes e o seletor em produção esconderia a lista real.
- **Sem dependência de outras stories** — usa só `tarefas` e `aparelhos` da #8; o `Toaster` do Sonner já existe em `src/components/ui/sonner.tsx`.
