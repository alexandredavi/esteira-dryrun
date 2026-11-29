---
issue: 15
epic: 6
slug: progresso-do-dia
status: dev
---

# #15 — Ver o progresso do dia

> Épico: #6 Concluir e ver o que falta · Gerado por `/esteira:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** estudante com rotina própria, **quero** ver quantas tarefas já fiz e quantas tenho no dia, **para** saber onde estou sem precisar contar.

### Contexto

CAP-3: o app mostra o progresso do dia como X de Y feitas e atualiza na hora ao concluir, desmarcar, anotar ou remover uma tarefa.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-15.1 — Mostra o progresso

```gherkin
Cenário: Mostra o progresso
  Dado que tenho 3 tarefas hoje e 1 está feita
  Quando olho a lista de hoje
  Então vejo 1 de 3 feitas
```

#### AC-15.2 — Atualiza ao concluir

```gherkin
Cenário: Atualiza ao concluir
  Dado que vejo 1 de 3 feitas
  Quando marco mais uma tarefa como feita
  Então vejo 2 de 3 feitas
```

#### AC-15.3 — Atualiza ao anotar uma tarefa nova

```gherkin
Cenário: Atualiza ao anotar uma tarefa nova
  Dado que vejo 2 de 3 feitas
  Quando anoto uma tarefa nova
  Então vejo 2 de 4 feitas
```

#### AC-15.4 — Sem tarefas não mostra progresso

```gherkin
Cenário: Sem tarefas não mostra progresso
  Dado que não tenho tarefas hoje
  Quando olho a lista de hoje
  Então não vejo o progresso do dia
```

### Fora de escopo

- Gráficos, sequências de dias ou estatísticas
- Progresso de dias anteriores

## Design

> Plano confirmado pela pessoa responsável antes da construção: o progresso é **uma linha de texto**, sem barra; e, neste protótipo, ele aparece **só nos estados de preview** (`?estado=`), por causa do conflito com o teste AC-14.3 descrito em "Decisões para a spec técnica".

### Rotas
- `/` (Hoje) — a mesma tela das #8 e #11 a #14. Dentro do card da lista, entre o divisor e as tarefas, entra a linha **"1 de 3 feitas"**: o número de feitas em `font-semibold text-primary`, o total em `font-semibold text-foreground`, as palavras em `text-sm text-muted-foreground`, os números em `tabular-nums`. Com nenhuma feita, o zero fica neutro (`text-foreground`): a primária marca o que andou. Singular com uma tarefa só ("0 de 1 feita"). O número conta o que está na lista agora, então muda na hora ao marcar, desmarcar, anotar e remover (a removida sai da conta já no prazo de desfazer e volta se a pessoa desfizer). Sem tarefas, a linha não aparece, junto com a lista. Tudo feito é dito do mesmo jeito ("3 de 3 feitas"), sem comemoração. A linha tem `aria-live="polite"` (sem `role="status"`), para leitores de tela ouvirem o número novo. **Sem `?estado=`, a lista é a real e não mostra o progresso** (veja as decisões).

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-15.1 | `/?estado=padrao` | Abra: a lista tem 3 tarefas ("Revisar o resumo de Bioquímica" e "Mandar o relatório do estágio para a Profa. Lúcia" pendentes, "Pagar a matrícula da academia" feita) e a linha diz "1 de 3 feitas". |
| AC-15.2 | `/?estado=padrao` | Marque "Revisar o resumo de Bioquímica": a linha vira "2 de 3 feitas" na hora. Desmarque e ela volta a "1 de 3 feitas". |
| AC-15.3 | `/?estado=padrao` | Com "2 de 3 feitas", anote "Imprimir a lista de exercícios de Cálculo II": a linha vira "2 de 4 feitas" quando a tarefa entra. (Remover uma tarefa também muda o total na hora.) |
| AC-15.4 | `/?estado=vazio` | Sem tarefas, só aparecem o campo e "Nada para hoje ainda. Anote a primeira tarefa.", sem a linha de progresso. Anote uma tarefa e a linha aparece com "0 de 1 feita". |

### Estados
| Estado | URL |
|---|---|
| Real (dados do aparelho, sem a linha de progresso neste protótipo) | `/` |
| Padrão (lista de exemplo em memória: 3 tarefas, 1 feita; anotar, marcar, corrigir e remover só nesta aba) | `/?estado=padrao` |
| Vazio (lista em memória que começa sem tarefas; sem a linha de progresso) | `/?estado=vazio` |
| Carregando | `/?estado=carregando` |
| Erro ao marcar (lista de exemplo; toda marcação falha) | `/?estado=erro` |

O progresso não tem carregando nem erro próprios: ele sai da lista. No carregando aparece o esqueleto da lista (#8), sem a linha. No erro, a marcação aparece na hora e, quando o "servidor" recusa (simulado em 0,7 s), a tarefa volta ao lugar com a mensagem da #14 e **o progresso volta ao número de antes** ("1 de 3 feitas"): ele só conta o que foi gravado.

### Componentes do DS
`Card`, `Separator`, `Input`, `Button`, `Checkbox`, `Tooltip` e `Sonner`, que a lista já usa. Novo: `src/components/hoje/progresso-do-dia.tsx` (`ProgressoDoDia`), um parágrafo com dois números. Não é componente de UI novo, é uma peça da tela de Hoje como `item-da-tarefa.tsx`; nenhum componente do shadcn serve para uma frase com números (o `Progress` do catálogo é uma barra, e a barra ficou de fora por decisão do plano e porque "gráficos" estão fora de escopo). Mudam `src/components/hoje/lista-de-hoje.tsx` (a conta de feitas, a linha e a prop `simulacao` do protótipo) e `src/app/(app)/page.tsx` (seletor `?estado=`).

### Mocks
`src/lib/mocks/progresso-do-dia.ts` — o seletor `?estado=`, as 3 tarefas de exemplo (uma feita, de quem estuda com rotina própria) e o atraso da falha simulada. `ListaDeHoje` voltou a ter a prop `simulacao` (`"memoria"` anota, marca, corrige e remove só nesta aba; `"falha"` faz isso e, além disso, toda marcação falha). A conta do progresso não é mock: ela sai da lista que está na tela, e continua igual com dados reais. O /esteira:dev troca o resto por dados reais.

### Autocrítica visual
Capturas em `.esteira/capturas/rodada-1` e `rodada-2` (`/`, padrão, vazio, carregando e erro, mais os roteiros "concluir mais uma", "anotar nova", "primeira tarefa no vazio" e "erro ao marcar"; desktop e celular), sem erro de console nem HTTP.
- Zero na primária — em "0 de 1 feita" o zero aparecia em verde e destacava o que não andou → o número de feitas só usa a primária quando é maior que zero.
- Mock — "Revisar o resumo de Bioquímica até o capítulo 7" quebrava a linha e deixava o "7" sozinho → o texto ficou "Revisar o resumo de Bioquímica".
- Nenhum clichê G1–G17. Sem KPI em cartão (G7): o progresso é uma frase dentro da lista, não um cartão de métrica no topo. Uma ação principal (Anotar, o único `Button` padrão). A primária aparece no número de feitas, que é o uso que o DS reserva para ela ("ação principal, check de tarefa feita, progresso"). Concluir tudo não comemora (princípio "Feito é visível, não barulhento").
- Assinatura: o README do DS não nomeia uma. O contador "X de Y feitas" em números tabulares é o candidato natural (o DS já cita "3 de 7" como exemplo de `tabular-nums`). Sugestão de revisão do DS: registrar o progresso do dia como a assinatura do Pauta.

### Decisões para a spec técnica
- **Conflito com o teste AC-14.3.** O teste `e2e/14-concluir-tarefa.spec.ts` (AC-14.3) compara o texto inteiro da página antes e depois de marcar (`expect(depois).toBe(antes)`). Com o progresso na lista real, "0 de 1 feita" vira "1 de 1 feita" e o teste quebra, embora o critério da #14 ("não vejo pontos, conquistas nem animação longa") não proíba um contador; o próprio CAP-3 pede que o progresso mude ao concluir. Por isso, neste protótipo a linha só aparece com `?estado=`. A spec técnica precisa decidir o ajuste do teste da #14 (ex.: comparar o texto da lista `Tarefas de hoje` em vez do `body`, ou excluir a linha de progresso da comparação) e então mostrar o progresso em `/`.
- **Onde contar.** O protótipo conta na tela (`visiveis.filter(ehFeita).length` e `visiveis.length`), a partir da mesma lista que já reflete as marcações e anotações otimistas, então o número muda na hora. Não precisa de dado novo no banco nem de consulta própria: `feitaEm` (#14) já basta.
- **Remoção no prazo de desfazer.** A tarefa escondida sai da conta na hora e volta se a pessoa desfizer; se o servidor recusar a remoção, ela volta para a conta junto com a lista.
- **Tarefa ainda entrando** (id `otimista-…`) já conta no total, como já aparece na lista.
- **`aria-live="polite"` sem `role="status"`**, para não colidir com o AC-14.3, que não aceita `role="status"` na página ao marcar.

## Técnica

### Visão geral
O progresso do dia ("X de Y feitas") passa a aparecer na lista real de Hoje. Não há dado novo: `feita_em` (#14) já diz o que está feito, e a lista que a tela mostra (já com as marcações, anotações e remoções otimistas) é a fonte da conta. Entra uma regra pura, `contarProgresso`, que a tela usa; `ProgressoDoDia` deixa de depender de `simulacao`. O seletor `?estado=`, o mock e a prop `simulacao` saem, e o teste de concluir sem distração da #14 deixa de comparar a página inteira.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `tarefas` (existente) | — | — | Sem mudança: `feita_em` (#14) basta. Nenhuma migração |
| `aparelhos` (existente) | — | — | Sem mudança |

### Regras de negócio
- `contarProgresso(tarefas)` em `src/lib/domain/progresso.ts` (pura) — recebe as tarefas que estão na lista e devolve `{ feitas, total }`: `total` é o número de tarefas, `feitas` as que têm `feitaEm` diferente de `null`. Tarefa ainda entrando (id `otimista-…`) conta no total; a removida no prazo de desfazer já não está na lista, então não conta. Lista vazia devolve `{ feitas: 0, total: 0 }`. (AC-15.1, AC-15.2, AC-15.3)
- Exibição em `src/components/hoje/lista-de-hoje.tsx` e `src/components/hoje/progresso-do-dia.tsx` (tela, não domínio) — a linha só aparece com `total > 0`; "feita" no singular com `total === 1`; `aria-live="polite"` sem `role="status"`; tudo feito é dito do mesmo jeito. (AC-15.1, AC-15.4)

### Contratos
- **Leitura:** nenhuma nova. `listarTarefasDeHoje` (#8, #14) → `ListaDeHoje` em `src/app/(app)/page.tsx`; a tela calcula o progresso com `contarProgresso` sobre a lista otimista.
- Não há action nova (anotar, marcar e remover, das #8, #13 e #14, já atualizam a lista, e o progresso acompanha), então não há mensagem de erro nova.
- **Tela:** `ListaDeHoje({ tarefas })` perde a prop `simulacao`; `ProgressoDoDia` recebe `feitas` e `total` de `contarProgresso`.

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `lerEstadoDePreview` e `?estado=` (`padrao`, `vazio`, `carregando`, `erro`) | Removidos. A página não lê `searchParams` |
| `TAREFAS_DE_EXEMPLO` | Removido. O teste anota as tarefas pela UI |
| `?estado=carregando` | Fallback do `<Suspense>` (`ListaCarregando`) |
| `?estado=erro`, `ATRASO_DA_FALHA_MS` e a prop `simulacao` | Removidos. O erro de marcar é o real, da #14 |
| `src/lib/mocks/progresso-do-dia.ts` | Apagado |
| `{simulacao ? <ProgressoDoDia …/> : null}` | `{total > 0 ? <ProgressoDoDia …/> : null}` |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Sem tarefas, "Nada para hoje ainda. Anote a primeira tarefa." e **sem** a linha de progresso (AC-15.4) |
| Carregando | Fallback do `<Suspense>` (`ListaCarregando`, #8), sem a linha |
| Erro | Abrir a lista: `src/app/(app)/error.tsx` (#8). Marcar com falha: a tarefa volta ao grupo de antes (#14) e o progresso volta ao número de antes, porque sai da mesma lista |

### Plano de testes
| AC | Teste de aceite (`e2e/15-progresso-do-dia.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-15.1 | `AC-15.1 — Mostra o progresso`: a página mostra "1 de 3 feitas" | Anota 3 tarefas pela UI e marca uma pela caixa; banco zerado antes de cada teste | `describe("contarProgresso")`: 3 tarefas com 1 feita → `{ feitas: 1, total: 3 }` |
| AC-15.2 | `AC-15.2 — Atualiza ao concluir`: de "1 de 3 feitas" marca outra e vê "2 de 3 feitas" (e desmarcar volta a 1) | Mesmo preparo do AC-15.1 | `describe("contarProgresso")`: marcar outra tarefa muda `feitas` e mantém `total` |
| AC-15.3 | `AC-15.3 — Atualiza ao anotar uma tarefa nova`: de "2 de 3 feitas" anota uma tarefa e vê "2 de 4 feitas" | Anota 3 e marca 2 pela UI | `describe("contarProgresso")`: tarefa pendente a mais muda só `total` |
| AC-15.4 | `AC-15.4 — Sem tarefas não mostra progresso`: sem tarefas, nenhum texto "de N feita(s)"; depois de anotar uma, aparece "0 de 1 feita" | Banco zerado, nenhuma tarefa | `describe("contarProgresso")`: lista vazia → `{ feitas: 0, total: 0 }` |

Ajuste do teste da #14: em `e2e/14-concluir-tarefa.spec.ts`, o teste de concluir sem distração passa a comparar o texto da **lista de tarefas** (`getByRole("list")`) antes e depois de marcar, no lugar de `page.locator("body")`. A linha de progresso fica fora da lista e muda de propósito ("0 de 1 feita" → "1 de 1 feita"); o resto do critério da #14 sobre distração (sem `audio`/`video`, sem `role="status"`, sem aviso do Sonner, sem ponto/conquista/parabéns, sem animação) continua. Testes extras, sem ID de AC: `a remoção tira a tarefa da conta e desfazer a devolve` e `marcar com a conexão caída volta ao número de antes`. Nenhum teste depende de hora do servidor.

### Decisões e riscos
- **A conta fica na tela, sobre a lista otimista, e não numa consulta própria (escolha do piloto)** — segue o protótipo: o número muda na hora ao marcar, anotar e remover sem ida ao servidor, e não repete a regra de contagem num segundo lugar; alternativa: um `contarProgressoDeHoje(db, …)` com `COUNT … FILTER`, que exigiria passar o número pela action e perderia o efeito imediato.
- **`contarProgresso` é uma função pura de domínio (escolha do piloto)** — a tela precisa dela (padrão "Regra pura usada pela tela"), e assim a regra tem teste de unidade e rastreabilidade; alternativa: contar inline na tela, sem teste de unidade.
- **Teste da #14 (concluir sem distração) ajustado em vez de esconder o progresso (escolha do piloto)** — o CAP-3 pede que o número mude ao concluir, então o teste que comparava o `body` inteiro compara só a lista; alternativa: manter o progresso fora de `/`, o que contraria o AC-15.1.
- **A linha de progresso não leva `role="status"`** — o teste da #14 não aceita `role="status"` ao marcar; `aria-live="polite"` já avisa leitores de tela.
- **Removida no prazo de desfazer sai da conta; se o servidor recusar, volta** — vem da lista da #13, nenhuma regra nova.
- **Novo padrão em `docs/arquitetura.md`** — "Derivar um número da lista na tela" (regra pura de domínio sobre a lista otimista).
- **Seletor `?estado=`, mock e `simulacao` removidos** — como nas #9 a #14.
- **Sem dependência de outras stories** — só `tarefas.feita_em` da #14; sem migração.
- **Nota para o dev:** `src/components/hoje/progresso-do-dia.tsx` já existe do protótipo e fica como está.

### Notas de implementação
- `contarProgresso` aceita um segundo parâmetro opcional, `ehFeita`, para a tela informar a marcação otimista (`useOptimistic` por id); sem ele, vale `feitaEm !== null`. A assinatura da Técnica (`contarProgresso(tarefas)`) continua valendo.
