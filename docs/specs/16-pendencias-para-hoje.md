---
issue: 16
epic: 7
slug: pendencias-para-hoje
status: design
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

<!-- Preenchido por /fsf:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
