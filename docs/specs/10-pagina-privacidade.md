---
issue: 10
epic: 4
slug: pagina-privacidade
status: design
---

# #10 — Consultar como meus dados são tratados

> Épico: #4 Lista de hoje, sem conta · Gerado por `/esteira:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional sobrecarregada, **quero** ler uma página curta de privacidade, **para** confiar que o Pauta não coleta meus dados pessoais nem o texto das minhas tarefas.

### Contexto

Requisito não funcional de privacidade e LGPD do PRD: nenhum dado pessoal é coletado, o texto das tarefas nunca vai para métricas e as métricas usam só eventos anônimos por aparelho, sem cookies de terceiros.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-10.1 — Acessa a privacidade a partir da lista

```gherkin
Cenário: Acessa a privacidade a partir da lista
  Dado que estou na lista de hoje
  Quando abro o link de privacidade
  Então vejo a página de privacidade em PT-BR
  E consigo voltar para a lista de hoje
```

#### AC-10.2 — Página explica o que é e o que não é coletado

```gherkin
Cenário: Página explica o que é e o que não é coletado
  Dado que estou na página de privacidade
  Quando leio o conteúdo
  Então vejo que nenhum dado pessoal é pedido nem coletado
  E vejo que o texto das tarefas não é usado em métricas
  E vejo que as métricas usam só eventos anônimos por aparelho
```

### Fora de escopo

- Banner de consentimento de cookies
- Excluir ou exportar dados pelo app

## Design

> **Decisão sem consulta:** esta etapa rodou numa sessão aberta por outra sessão, sem ninguém para confirmar o plano. As escolhas abaixo são a recomendação da etapa, para revisão no PR.

### Rotas
- `/privacidade` — página curta de leitura, dentro do shell do app: título, data da última atualização, uma frase de abertura e três seções (o que o Pauta não pede, o que fica guardado, o que o Pauta conta). A única ação principal é "Voltar para hoje", no fim da página.
- `/` (Hoje) — o aviso "Sua lista fica neste aparelho" ganha o link "Como o Pauta trata seus dados". O cabeçalho do app ganha "Privacidade" na navegação, ao lado de "Hoje".

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-10.1 | `/` → `/privacidade` → `/` | Na lista de hoje, clique em "Como o Pauta trata seus dados" (no aviso, abaixo da lista) ou em "Privacidade" no cabeçalho. A página abre em PT-BR. Para voltar, clique em "Voltar para hoje" no fim da página ou em "Hoje" no cabeçalho. |
| AC-10.2 | `/privacidade` | Leia as seções: "O que o Pauta não pede" diz que nenhum dado pessoal é pedido nem coletado; "O que o Pauta conta" lista os três eventos anônimos por aparelho (primeiro acesso, tarefa criada, tarefa concluída) e diz que o texto das tarefas nunca entra nessas contagens. |

### Estados
| Estado | URL |
|---|---|
| Padrão | `/privacidade` |
| Vazio | Não se aplica: a página é texto fixo, não tem lista que possa estar vazia. `/privacidade?estado=vazio` mostra o conteúdo normal |
| Carregando | `/privacidade?estado=carregando` |
| Erro | `/privacidade?estado=erro` |

### Componentes do DS
`Alert` (`variant="destructive"` no estado de erro), `buttonVariants` em `Link` ("Voltar para hoje" no padrão e "Tentar de novo" em `secondary`), `Separator`, `Skeleton`. Novos: nenhum componente de UI. Um componente de tela em `src/components/privacidade/conteudo-da-privacidade.tsx`, com o texto da página e os estados carregando e erro. Seções são título e espaçamento, sem `Card` (a página é leitura, não tem unidade para embrulhar).

### Mocks
`src/lib/mocks/privacidade.ts` — só o seletor `?estado=` (`padrao`, `carregando`, `erro`). O texto da página é conteúdo final, não mock. O /esteira:dev decide se mantém ou remove o seletor.

**Para a spec técnica:**
- O texto de "O que fica guardado" descreve o que o app faz hoje (#8): o texto das tarefas fica no servidor, ligado ao cookie anônimo `pauta_aparelho`, criado no primeiro anotar. O aviso da #9 ("Ela fica guardada só neste aparelho e neste navegador") diz outra coisa, e as duas frases precisam concordar.
- Os três eventos anônimos ainda não existem no app (a ferramenta de métricas é dependência do PRD). A página descreve o que o PRD promete.
- `src/app/(app)/error.tsx` vale para o grupo inteiro e diz "Não deu para abrir sua lista." Um erro real em `/privacidade` mostraria esse texto. Avaliar um `error.tsx` próprio da rota.

### Autocrítica visual
Capturas de `/`, `/privacidade` e `/privacidade?estado=vazio|carregando|erro`, em desktop e celular, em duas rodadas.
- Estado de erro — `/privacidade?estado=erro` — o "Tentar de novo" ficou dentro do `AlertDescription`, que sublinha todo `<a>`: virou um link vermelho sem forma de botão e com espaço sobrando → saiu da descrição e virou `Button secondary` de 44px (rodada 2).
- Texto — `/privacidade` — as descrições dos eventos começavam em minúscula ("quando o Pauta abre…") e liam como fragmento → viraram frases completas ("Uma tarefa foi anotada. O texto dela não vai junto.").
- G1–G9, G12–G17: nenhum encontrado. Sem card, sem grade de três, sem hero, sem KPI; uma ação principal por estado; nenhum ícone, emoji, exclamação ou dado de mentira (a única data é a da atualização da página).
- G10 (Inter) — mantido: escolha do DS aprovado, com motivo (leitura no celular, acentos, números tabulares) e alternativa registrada no README do DS.
- G11 — mantido: o título usa `text-3xl` (30px) e o corpo `text-base` (16px), um pouco abaixo do dobro que o guia pede. É a escala do DS aprovado e a mesma da tela Hoje; mudar só aqui quebraria a consistência. Fica para o DS decidir.
- Assinatura: o README do DS não define um elemento de assinatura, então não há o que aplicar nestas telas.

## Técnica

<!-- Preenchido por /esteira:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
