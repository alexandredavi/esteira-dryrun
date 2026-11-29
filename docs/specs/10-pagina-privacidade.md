---
issue: 10
epic: 4
slug: pagina-privacidade
status: spec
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

> **Decisão sem consulta:** esta etapa rodou numa sessão aberta por outra sessão, sem ninguém para responder perguntas. Cada escolha está registrada em "Decisões e riscos", para revisão no PR.

### Visão geral
A story é de conteúdo. A página `/privacidade` e os dois caminhos até ela (link no aviso da lista e "Privacidade" no cabeçalho) já estão na `main` desde o protótipo. Para ela existir de verdade, só falta tirar o seletor de preview `?estado=` e o mock, para a página virar estática (pré-renderizada inteira no build, sem `<Suspense>` e sem ler `searchParams`), e dar à rota um `error.tsx` próprio, para um erro em `/privacidade` não mostrar o texto "Não deu para abrir sua lista." do grupo. Não há tabela, coluna, regra de domínio nem server action nova.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `aparelhos` (existente) | — | — | Sem mudança. É o "código aleatório" que a página descreve: UUID no cookie `pauta_aparelho`, sem dado pessoal |
| `tarefas` (existente) | — | — | Sem mudança. É "o texto das suas tarefas" que a página diz que fica guardado, ligado a `aparelho_id` |

Sem migração nesta story. Nenhuma tabela de eventos: as métricas ainda não existem no app (ver Decisões).

### Regras de negócio
Nenhuma função de domínio nova. O texto da página é conteúdo fixo da UI (`src/components/privacidade/conteudo-da-privacidade.tsx`), não uma regra. Ele precisa continuar verdadeiro em relação ao que o código faz hoje:
- "Nenhum dado pessoal é pedido nem coletado" (AC-10.2): nenhuma tela pede nome, e-mail, telefone, senha ou localização, e o schema só tem `aparelhos` (UUID + data) e `tarefas` (texto + dia).
- "O que fica guardado" (AC-10.2): `anotarTarefa(db, aparelhoId, texto, agora)` em `src/lib/domain/tarefas.ts` grava o texto ligado ao aparelho; o cookie `pauta_aparelho` (httpOnly, do próprio domínio) nasce no primeiro `anotar`, como a página diz.
- "O texto das tarefas nunca entra nessas contagens" e "só eventos anônimos por aparelho" (AC-10.2): hoje não há nenhuma contagem. Quem implementar as métricas tem que seguir esta página (ver Decisões).

### Contratos
- **Leitura:** nenhuma. `src/app/(app)/privacidade/page.tsx` vira um server component sem `await`: cabeçalho (`h1` "Privacidade" e "Atualizada em 28/11/2026"), `<ConteudoDaPrivacidade />`, `Separator` e o link "Voltar para hoje" (`href="/"`). Não recebe `searchParams`. O build deve listar `/privacidade` como `○ (Static)`.
- **Server action:** nenhuma.
- **Erro da rota:** novo `src/app/(app)/privacidade/error.tsx` (client), com a assinatura do `error.tsx` que já existe no grupo (`{ error, retry }`, `retry` estável desde o Next 16.3). Mostra o `Alert` destrutivo do protótipo ("Não deu para abrir esta página." / "Tente de novo em instantes. Sua lista de hoje continua como estava.") com um `Button variant="secondary"` "Tentar de novo" que chama `retry()`, fora do `AlertDescription` (lá dentro o shadcn sublinha links e quebra a forma de botão). Abaixo, o link "Voltar para hoje".
- **Navegação (AC-10.1):** links com nomes acessíveis estáveis, que o teste usa: "Como o Pauta trata seus dados" (no aviso `role="note"` "Sua lista fica neste aparelho"), "Privacidade" e "Hoje" (navegação "Principal" do `AppShell`) e "Voltar para hoje" (na página).
- **Estrutura do conteúdo (AC-10.2):** cada seção é `<section aria-labelledby>`, ou seja, uma `region` com o nome do título: "O que o Pauta não pede", "O que fica guardado", "O que o Pauta conta". Os eventos ficam num `<dl>`: "Primeiro acesso", "Tarefa criada", "Tarefa concluída".
- **Idioma:** `<html lang="pt-BR">` vem do `src/app/layout.tsx` (sem mudança) e o `metadata.title` da página é "Privacidade · Pauta".

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `lerEstadoDaPrivacidade` e `?estado=` (`padrao`, `carregando`, `erro`) | Removidos. A página não lê `searchParams` e não tem `<Suspense>` |
| `src/lib/mocks/privacidade.ts` | Apagado, com a pasta `src/lib/mocks/` (fica vazia) |
| `PrivacidadeCarregando` (`?estado=carregando`) | Removido. A página é estática e chega pronta no HTML; não há estado carregando |
| `PrivacidadeComErro` (`?estado=erro`) | Vira o conteúdo do `src/app/(app)/privacidade/error.tsx`, com `retry()` no lugar do link para `/privacidade` |
| `ConteudoDaPrivacidade`, `AppShell` com "Privacidade", link no `AvisoDoAparelho` | Ficam como estão: são UI real, não mock |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Não se aplica: a página é texto fixo, não depende de dado |
| Carregando | Não há: a página é pré-renderizada no build e sai inteira no HTML. Na navegação a partir da `/`, o Next já busca a página antes, pelo prefetch do `Link` |
| Erro | `src/app/(app)/privacidade/error.tsx`: `Alert` destrutivo "Não deu para abrir esta página." com "Tentar de novo" (`retry()`) e "Voltar para hoje" |

### Plano de testes
| AC | Teste de aceite (`e2e/10-pagina-privacidade.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-10.1 | `AC-10.1 — Acessa a privacidade a partir da lista`: abre `/` e vê o `h1` "Hoje"; dentro de `getByRole("note", { name: "Sua lista fica neste aparelho" })`, clica no link "Como o Pauta trata seus dados"; espera a URL `/privacidade`, o `h1` "Privacidade" e `html[lang="pt-BR"]`; clica em "Voltar para hoje" e vê de novo a URL `/` e o `h1` "Hoje". Repete a ida pelo link "Privacidade" da navegação "Principal" e a volta por "Hoje" | Contexto novo, banco zerado. Abrir `/` já é "estar na lista de hoje" | — (navegação e texto fixos, cobertos pelo aceite) |
| AC-10.2 | `AC-10.2 — Página explica o que é e o que não é coletado`: abre `/privacidade`; na `region` "O que o Pauta não pede" vê "Nenhum dado pessoal é pedido nem coletado"; na `region` "O que o Pauta conta" vê "eventos anônimos por aparelho", os três termos "Primeiro acesso", "Tarefa criada", "Tarefa concluída" e "O texto das tarefas nunca entra nessas contagens". Para conferir que a página diz a verdade, anota "Renovar a CNH" na `/` e confere que o único cookie do contexto é `pauta_aparelho`, do domínio do app | Contexto novo, banco zerado. Anotar pela UI para gerar o cookie, sem acesso ao banco | — |

Nenhum AC depende de tempo: o teste não usa `page.clock`. A data "Atualizada em 28/11/2026" é texto fixo e não entra nas asserções.

### Decisões e riscos
- **Sem mudança no banco** — a página descreve o que a #8 já grava; nenhum AC pede dado novo.
- **Página estática, sem seletor de estado** — com o mock fora, a página não tem dado em tempo de execução; ler `searchParams` só para um preview obrigaria o `<Suspense>` e um `?estado=` em produção que esconde o texto real.
- **`error.tsx` próprio da rota** — o `error.tsx` do grupo `(app)` foi escrito para a lista ("Não deu para abrir sua lista." + o aviso do aparelho) e apareceria em `/privacidade`. Um arquivo pequeno resolve. Ele não tem teste de aceite: não há como provocar o erro numa página estática sem mexer no código.
- **Aviso da #9 diverge do armazenamento real (não muda nesta story)** — o aviso diz "Ela fica guardada só neste aparelho e neste navegador", mas o texto das tarefas fica no servidor, ligado ao cookie anônimo; o que é verdade é que a lista só **abre** neste navegador. A página de privacidade diz o que o código faz. Mudar o aviso mexe no AC-9.1 (story fechada) e no teste `AC-9.1`, então é decisão de produto: **recomendo uma story nova no backlog** para trocar a frase por algo como "Ela só abre neste aparelho e neste navegador" e ajustar o AC-9.1.
- **Métricas descritas antes de existirem** — o PRD promete três eventos anônimos por aparelho, mas a ferramenta de métricas é dependência sem story no backlog. A página descreve a promessa ("só três eventos"), o que continua verdadeiro enquanto nada é contado. **Risco:** a story que instrumentar as métricas precisa seguir esta página (sem o texto da tarefa, sem cookie de terceiros) ou atualizá-la no mesmo PR.
- **Risco de LGPD a revisar** — (1) o texto livre da tarefa pode conter dado pessoal que a própria pessoa digita (ex.: "Ligar para a Dra. Renata"); a página não promete que o texto não tem dado pessoal, só que o Pauta não pede nenhum. (2) A hospedagem (Vercel) registra IP nos logs de acesso; a página não fala disso. Nenhum dos dois é AC desta story; vale uma leitura jurídica antes do lançamento.
- **Verificação de veracidade no teste do AC-10.2** — além de ler o texto, o teste confere que o único cookie é o `pauta_aparelho`. Se alguém acrescentar um cookie de terceiros, o teste quebra junto com a promessa da página.
- **Sem dependência de outras stories** — usa só o que a #8 e a #9 já entregaram.
