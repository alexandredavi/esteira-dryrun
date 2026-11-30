---
issue: 16
epic: 7
slug: pendencias-para-hoje
status: spec
---

# #16 — Receber as pendências de ontem na lista de hoje

> Épico: #7 Pendências passam sozinhas para amanhã · Gerado por `/fsf:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional sobrecarregada, **quero** encontrar na lista de hoje o que ficou pendente ontem, **para** não precisar reescrever nada para continuar.

### Contexto

CAP-4: o dia vira à meia-noite no fuso do aparelho. Ao abrir num dia novo, as pendentes de dias anteriores passam para hoje, na mesma ordem e antes das tarefas criadas hoje. As tarefas feitas em dias anteriores saem da lista.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-16.1 — Pendências de ontem aparecem hoje

```gherkin
Cenário: Pendências de ontem aparecem hoje
  Dado que ontem deixei pendentes Pagar boleto e Revisar a apresentação, nessa ordem
  Quando abro o Pauta hoje
  Então vejo Pagar boleto e Revisar a apresentação na lista de hoje, nessa ordem
```

#### AC-16.2 — Pendências vêm antes das tarefas de hoje

```gherkin
Cenário: Pendências vêm antes das tarefas de hoje
  Dado que a pendência Pagar boleto veio de ontem
  Quando anoto Ligar para o contador hoje
  Então Pagar boleto aparece antes de Ligar para o contador
```

#### AC-16.3 — Tarefas feitas ontem saem da lista

```gherkin
Cenário: Tarefas feitas ontem saem da lista
  Dado que ontem marquei Comprar café como feita
  Quando abro o Pauta hoje
  Então não vejo Comprar café na lista de hoje
```

#### AC-16.4 — O dia vira à meia-noite

```gherkin
Cenário: O dia vira à meia-noite
  Dado que deixei Pagar boleto pendente às 23h50
  Quando abro o Pauta às 00h10 do dia seguinte
  Então vejo a data do novo dia
  E vejo Pagar boleto na lista de hoje
```

### Fora de escopo

- Indicador de há quanto tempo a tarefa está pendente
- Descartar pendências antigas em lote
- Tela de histórico

## Design

### Rotas
- `/` (Hoje) — a mesma tela da lista. Nada novo aparece na tela real: a pendência de ontem entra na lista de hoje como qualquer tarefa, antes das anotadas hoje (o indicador "de ontem" é da #17). Sem `?estado=`, a página continua real e intacta.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-16.1 | `/?estado=padrao` | A lista de domingo abre com Pagar boleto e Revisar a apresentação, vindas de sábado, nessa ordem, no topo. |
| AC-16.2 | `/?estado=padrao` | Anote Ligar para o contador: ela entra no fim, depois de Pagar boleto (e depois da Dra. Helena, anotada hoje cedo). |
| AC-16.3 | `/?estado=virada` | Às 23h50 de sábado, Comprar café está feita. Clique em Avançar para 00h10: ela não está na lista de domingo. Também em `/?estado=vazio`: ontem ficou tudo feito, então hoje começa vazio. |
| AC-16.4 | `/?estado=virada` | A data mostra Sábado, 28/11/2026 e Pagar boleto pendente. Clique em Avançar para 00h10: a data vira Domingo, 29/11/2026 e Pagar boleto está na lista. O que for anotado, marcado ou desmarcado antes de avançar entra na virada. Voltar para 23h50 recomeça. |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/?estado=padrao` |
| Vazio | `/?estado=vazio` |
| Carregando | `/?estado=carregando` |
| Erro | `/?estado=erro` (o mesmo aviso do `error.tsx` da rota: a passagem das pendências falhou e a lista não abriu; Tentar de novo abre o estado padrão) |
| Virada (só prévia) | `/?estado=virada` |

### Componentes do DS
Card, Input, Button, Checkbox, Separator, Skeleton, Alert, Tooltip (os da lista que já existe). Novos: nenhum. O aviso de erro da lista saiu do `error.tsx` para `src/components/hoje/erro-da-lista.tsx`, sem mudar o texto nem a marcação, para a prévia `?estado=erro` reusar sem lançar erro.

A faixa tracejada com Avançar para 00h10 é só da prévia `virada` (`src/components/hoje/previa-das-pendencias.tsx`): não é parte do produto.

### Mocks
`src/lib/mocks/pendencias-para-hoje.ts` — as listas de sábado e domingo, as datas fixas da prévia e `virarODia` (as pendentes passam na ordem de anotação; as feitas ficam no dia delas). `?estado=` liga a simulação em memória da lista (`simulacao` em `ListaDeHoje`): anotar, corrigir, marcar e remover ficam só na aba, sem banco.

**Troca dos mocks** (para o /fsf:dev apagar): `src/lib/mocks/pendencias-para-hoje.ts`, `src/components/hoje/previa-das-pendencias.tsx`, a prop `simulacao` de `ListaDeHoje` e a leitura de `?estado=` em `src/app/(app)/page.tsx` (inclusive em `DataDoServidor`). A passagem real acontece no servidor, ao listar as tarefas de hoje.

**Para a spec técnica:** a story diz que o dia vira "no fuso do aparelho", mas o código calcula "hoje" no servidor em America/Sao_Paulo (`src/lib/domain/dia.ts`, desde a #8). O protótipo segue o código; o /fsf:spec decide se mantém o fuso fixo ou passa a usar o do aparelho. A ordem "pendências antes das de hoje" já sai da ordem por `criadaEm` se a pendência mantiver o instante em que foi anotada.

### Autocrítica visual
Duas rodadas de captura (desktop e celular, 6 rotas e 3 roteiros: anotar depois das pendências, virar o dia, anotar antes de virar).
- Console — `/?estado=erro` — a prévia lançava erro para mostrar o `error.tsx` e sujava o console (React #441) → passou a renderizar o mesmo aviso, extraído para `erro-da-lista.tsx`.
- Texto — `/?estado=virada` — "O que ficou pendente passou para hoje" quebrava em três linhas no celular → "As pendentes passaram para hoje".
- No desktop, o botão da faixa de prévia ainda desce para a linha de baixo depois da virada; mantido, por ser só da prévia.
- Nenhum clichê G1–G17: uma ação principal (Anotar), a primária só no Anotar, no check e no progresso, sem card novo, KPI, ícone ou exclamação; nomes e horários variados.

## Técnica

### Visão geral
As pendentes de dias anteriores passam para hoje quando a lista de Hoje é aberta. Não há tabela nem coluna nova: a passagem é um único `UPDATE` que move `tarefas.dia` das pendentes antigas para o dia de hoje e mantém `criada_em`, então elas já saem antes das anotadas hoje e na mesma ordem de antes. As feitas de dias anteriores ficam com o dia delas e simplesmente não são lidas. Entra uma função de domínio, chamada por `listarTarefasDeHoje`, e o protótipo (`?estado=`, mock, faixa de prévia, prop `simulacao`) sai.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `tarefas` (existente) | `dia` | `date` | Sem mudança de schema. Passa a ser **atualizada** pela passagem: pendente (`feita_em is null`) com `dia < hoje` ganha `dia = hoje` |
| `tarefas` (existente) | `criada_em` | `timestamptz` | Não muda na passagem; é ela que mantém a ordem (pendência antes das de hoje, e a ordem entre pendências) |
| `aparelhos` (existente) | — | — | Sem mudança |

Nenhuma migração. O índice `tarefas_aparelho_dia_idx (aparelho_id, dia, criada_em)` serve a passagem e a leitura.

### Regras de negócio
- `passarPendenciasParaHoje(db, aparelhoId, agora)` em `src/lib/domain/tarefas.ts` — um único `UPDATE tarefas SET dia = hoje WHERE aparelho_id = … AND dia < hoje AND feita_em IS NULL`, com `hoje = diaDeHoje(agora)`. Sem transação e idempotente: rodar de novo, ou duas abas ao mesmo tempo, dá o mesmo resultado. Não mexe em `criada_em`, então a ordem se mantém; não toca nas feitas de dias anteriores, que saem da lista por terem outro `dia`. Aparelho inválido lança, como as demais. (AC-16.1, AC-16.2, AC-16.3)
- `listarTarefasDeHoje(db, aparelhoId, agora)` em `src/lib/domain/tarefas.ts` — passa a chamar `passarPendenciasParaHoje` antes de ler; mantém "pendentes primeiro, depois as feitas, cada grupo por `criada_em`". Sem aparelho, `[]` sem tocar no banco. (AC-16.1, AC-16.2, AC-16.3)
- `diaDeHoje(agora)` em `src/lib/domain/dia.ts` (pura) — o dia vira à meia-noite de America/Sao_Paulo: 23h50 e 00h10 do dia seguinte dão datas diferentes, e a lista de 00h10 já traz a pendente de 23h50. (AC-16.4)
- `anotarTarefa(db, aparelhoId, texto, agora)` em `src/lib/domain/tarefas.ts` — sem mudança de código: a tarefa nova entra com `dia = hoje` e `criada_em = agora`, depois de qualquer pendência que veio de antes. (AC-16.2)

### Contratos
- **Leitura:** `listarTarefasDeHoje` → `ListaDeHojeDoAparelho` em `src/app/(app)/page.tsx`. A passagem acontece dentro dela, no servidor, na primeira abertura do dia; a data do cabeçalho segue de `formatarDataDeHoje(new Date())`.
- **Actions:** nenhuma nova nem alterada (anotar, marcar e remover seguem como estão). O `refresh()` que elas já fazem reabre a lista e passa as pendências, se a aba ficou aberta de um dia para o outro.
- **Erros:** se a passagem ou a leitura falhar, a exceção sobe para `src/app/(app)/error.tsx` ("a lista não abriu"), como já é na #8. Sem mensagem nova.

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `src/lib/mocks/pendencias-para-hoje.ts` (listas de sábado e domingo, `virarODia`, `DATA_DE_HOJE`, `lerEstadoDePreview`) | Apagado |
| `src/components/hoje/previa-das-pendencias.tsx` (`PreviaDaVirada`, `DataDaPrevia`, `ErroDaPrevia`) | Apagado |
| Prop `simulacao` de `ListaDeHoje` | Removida; a lista só usa as actions reais |
| Leitura de `?estado=` em `src/app/(app)/page.tsx` e em `DataDoServidor` | Removida; a página não lê `searchParams` |
| `?estado=carregando` | Fallback do `<Suspense>` (`ListaCarregando`) |
| `?estado=erro` | `src/app/(app)/error.tsx`, que passa a usar `src/components/hoje/erro-da-lista.tsx` (já extraído no protótipo, mesmo texto) |
| `?estado=vazio` | Lista real sem tarefas |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Aparelho sem pendentes e sem tarefas de hoje (inclui o dia em que tudo de ontem estava feito): "Nada para hoje ainda. Anote a primeira tarefa." |
| Carregando | Fallback do `<Suspense>` (`ListaCarregando`, #8) |
| Erro | `src/app/(app)/error.tsx`: a passagem ou a leitura falhou, a lista não abriu, "Tentar de novo" chama `retry()` |

### Plano de testes
| AC | Teste de aceite (`e2e/16-pendencias-para-hoje.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-16.1 | `AC-16.1 — Pendências de ontem aparecem hoje`: anota Pagar boleto e Revisar a apresentação, recarrega a página e vê as duas na lista, nessa ordem | Pela UI, com a hora real. O dia anterior não é alcançável pela UI nem pelo `page.clock` | `describe("passarPendenciasParaHoje")`: pendentes de `dia` anterior (inclusive de dois dias antes) passam para o dia de `agora`, na ordem de `criada_em`; `describe("listarTarefasDeHoje")`: devolve as duas, nessa ordem, quando `agora` é o dia seguinte |
| AC-16.2 | `AC-16.2 — Pendências vêm antes das tarefas de hoje`: com Pagar boleto na lista, anota Ligar para o contador e vê Pagar boleto antes dela | Anota Pagar boleto pela UI e recarrega | `describe("listarTarefasDeHoje")`: pendência passada de ontem, anotar hoje, a pendência vem antes; `describe("anotarTarefa")`: a nova entra com o dia de hoje |
| AC-16.3 | `AC-16.3 — Tarefas feitas ontem saem da lista`: marca Comprar café como feita e confere que outra tarefa pendente segue na lista e a feita vai para o grupo das feitas (sem ela sumir no mesmo dia) | Anota e marca pela UI | `describe("passarPendenciasParaHoje")`: feita de ontem não passa e não aparece na lista de hoje; feita hoje continua; pendência de outro aparelho não é movida |
| AC-16.4 | `AC-16.4 — O dia vira à meia-noite`: ao abrir, vê a data de hoje no cabeçalho e a pendente anotada antes na lista | Anota pela UI, recarrega e confere a data em America/Sao_Paulo | `describe("diaDeHoje")`: 23h50 e 00h10 de São Paulo dão dias diferentes; `describe("listarTarefasDeHoje")`: pendente de 23h50, aberta às 00h10, aparece na lista do novo dia |

Os testes de aceite desta story só conseguem provar o que a hora real do servidor permite: o `page.clock` não vira o dia no servidor e o teste não acessa o banco. A virada de verdade (ontem → hoje, 23h50 → 00h10) é provada nos testes de unidade, com `agora` fixo e o PGlite em memória, onde as tarefas são criadas em um dia e lidas no seguinte.

### Decisões e riscos
- **O dia continua o de America/Sao_Paulo, calculado no servidor (escolha do Mr. Whiz)** — a story fala em "fuso do aparelho", mas o dia já é o de São Paulo desde a #8 e o produto é para o Brasil; usar o fuso do aparelho exigiria mandar o fuso a cada leitura e escrita, com a data do cabeçalho e o `dia` das tarefas dependendo de cookie ou de client; alternativa: guardar o fuso no cookie do aparelho e passar a `diaDeHoje(agora, fuso)`, o que mudaria `dia.ts` e todas as funções que recebem `agora`.
- **A passagem acontece ao listar, não por tarefa agendada nem na action (escolha do Mr. Whiz)** — o app não tem agendador, e quem abre o app é quem vê a lista; é um `UPDATE` idempotente, então abas em paralelo não se atrapalham; alternativa: passar também dentro de `anotarTarefa`, o que cobriria uma aba aberta de um dia para o outro, mas o `refresh()` da action já reabre a lista.
- **Passar mudando `dia` e mantendo `criada_em` (escolha do Mr. Whiz)** — dá a ordem pedida pelo AC-16.2 sem coluna nova, sem cópia da tarefa e sem migração; consequência: o dia em que a tarefa nasceu se perde, e o indicador "de ontem" da #17 precisará de uma coluna própria (ex.: `criada_em` já serve para a idade, ou `dia_original` nullable); alternativa: coluna `dia_original` agora, adiantando a #17.
- **As feitas de dias anteriores ficam no banco, só fora da lista (escolha do Mr. Whiz)** — apagar é irreversível e a story só pede que saiam da lista; alternativa: `DELETE` na passagem, que limparia o banco mas perderia o dado para um futuro histórico (fora de escopo aqui).
- **Teste de aceite com hora real (escolha do Mr. Whiz)** — segue a regra da fábrica de que o tempo do servidor se verifica em unidade; alternativa: um relógio injetável só em modo `E2E=1` (cabeçalho ou cookie lido por `new Date()` no servidor), que daria testes de aceite fiéis aos cenários, mas cria um caminho de código de teste na produção.
- **Sem ajuste de teste de aceite de outra story** — o protótipo não mostrou novidade só com `?estado=` que dependa de mudar um `e2e/` existente.
- **Novo padrão em `docs/arquitetura.md`** — "Virada do dia".
- **Sem dependência de outras stories** — só `tarefas` (#8, #14); nenhuma migração.
- **Risco: pendências acumuladas** — quem fica dias sem abrir recebe todas as pendências de uma vez, na ordem de anotação; o tratamento disso é da #18.
