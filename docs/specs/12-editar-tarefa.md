---
issue: 12
epic: 5
slug: editar-tarefa
status: spec
---

# #12 — Corrigir o texto de uma tarefa

> Épico: #5 Anotar e ajustar tarefas do dia · Gerado por `/esteira:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional sobrecarregada, **quero** corrigir o texto de uma tarefa já anotada, **para** que a lista diga exatamente o que preciso fazer.

### Contexto

CAP-2: a pessoa pode corrigir o texto de uma tarefa. As mesmas regras de texto da criação valem na edição (1 a 200 caracteres, sem espaços nas pontas).

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-12.1 — Corrige o texto

```gherkin
Cenário: Corrige o texto
  Dado que tenho a tarefa Ligar pro contador
  Quando altero o texto para Ligar para o contador e confirmo
  Então vejo Ligar para o contador no mesmo lugar da lista
```

#### AC-12.2 — Cancela a edição

```gherkin
Cenário: Cancela a edição
  Dado que estou editando a tarefa Ligar para o contador
  Quando cancelo a edição
  Então a tarefa continua com o texto Ligar para o contador
```

#### AC-12.3 — Não aceita texto vazio

```gherkin
Cenário: Não aceita texto vazio
  Dado que estou editando a tarefa Ligar para o contador
  Quando apago todo o texto e confirmo
  Então a tarefa continua com o texto Ligar para o contador
```

### Fora de escopo

- Histórico de edições
- Mover a tarefa para outro dia

## Design

> **Plano seguido sem rodada de confirmação:** a pessoa responsável não respondeu durante a etapa. As escolhas abaixo são a recomendação da etapa, para revisão no PR.

### Rotas
- `/` (Hoje) — a mesma tela da #8, #9 e #11. Cada tarefa ganha, à direita, um botão discreto com um **lápis** (`ghost`, ícone em `muted-foreground`, nome acessível "Corrigir “…”" e tooltip "Corrigir"). Ao tocar, a linha vira um campo com o texto atual, já com o foco e o texto selecionado, e os botões **Cancelar** e **Salvar**. Enter salva, Esc cancela. A tarefa corrigida fica no mesmo lugar da lista e o foco volta para o botão Corrigir dela. Só uma tarefa fica em edição por vez. Sem `?estado=`, a lista e o anotar são os reais; a **correção vale só nesta aba** (ainda não há action de editar).

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-12.1 | `/?estado=padrao` | Toque no **lápis** ao lado de "Ligar pro contador", escreva "Ligar para o contador" e aperte Enter (ou **Salvar**): a tarefa mostra o texto novo na primeira posição da lista, onde estava. |
| AC-12.2 | `/?estado=padrao` | Corrija "Ligar pro contador" para "Ligar para o contador" (AC-12.1) e toque no **lápis** de novo. Mude o texto e toque em **Cancelar** (ou aperte Esc): a tarefa continua "Ligar para o contador". |
| AC-12.3 | `/?estado=padrao` | Toque no **lápis**, apague todo o texto e aperte Enter: a edição continua aberta, aparece "Escreva o novo texto ou cancele." e a tarefa não muda. **Cancelar** mostra o texto de antes. Só espaços conta como vazio. |

### Estados
| Estado | URL |
|---|---|
| Real (dados do aparelho e anotar reais; a correção fica em memória) | `/` |
| Padrão (lista de exemplo em memória, com "Ligar pro contador") | `/?estado=padrao` |
| Vazio (lista em memória, começa sem tarefas; anote e corrija sem banco) | `/?estado=vazio` |
| Carregando | `/?estado=carregando` |
| Erro ao corrigir (lista de exemplo; toda correção falha depois de 0,7 s) | `/?estado=erro` |

`?estado=padrao` diverge da #11 (onde era igual a `/`): sem uma lista de exemplo, quem revisa num preview novo não teria tarefa para corrigir. O erro desta story é o de **salvar a correção**: o texto novo aparece na hora; quando o servidor recusa, o texto anterior volta, a edição reabre com o que a pessoa tentou (cursor no fim, sem selecionar, para digitar não apagar) e aparece "Não deu para salvar a correção. Tente de novo." (`role="alert"`). Enter tenta de novo. O erro de abrir a lista continua no `src/app/(app)/error.tsx` (#8).

### Componentes do DS
`Button` (`ghost` + `size="icon"` com o ícone `Pencil` para Corrigir, `ghost` para Cancelar, `secondary` para Salvar), `Input`, `Label` (oculto visualmente, "Corrigir a tarefa “…”"). O botão do lápis tem `aria-label` com o texto da tarefa e um `Tooltip` "Corrigir" (o DS pede Tooltip para ícone sem texto). Perto do limite aparece o mesmo contador da #11 ("183 de 200", `tabular-nums`). Novo: `src/components/hoje/item-da-tarefa.tsx`, a linha da lista com os modos ver e corrigir. Não é um componente de DS: é a combinação de `Button`, `Input` e `Label` separada de `lista-de-hoje.tsx` para o formulário de correção não inchar a lista (175 linhas antes, 233 agora só com o estado das correções). Mudam `src/components/hoje/lista-de-hoje.tsx` (correções, prop `simulacao` do protótipo) e `src/app/(app)/page.tsx` (seletor `?estado=`).

### Mocks
`src/lib/mocks/editar-tarefa.ts` — o seletor `?estado=`, as 5 tarefas de exemplo, a mensagem de falha simulada e o tempo da simulação. `ListaDeHoje` ganhou a prop `simulacao` (`"memoria"` anota e corrige só na aba; `"falha"` faz toda correção falhar). A correção, em todos os modos, é um estado local por id (`correcoes`): nada vai para o banco. A regra do texto (1 a 200, sem espaços nas pontas) vem do módulo puro `src/lib/domain/texto-da-tarefa.ts`, o mesmo do servidor, sem duplicar. O /esteira:dev troca por dados reais.

### Autocrítica visual
Capturas em `.esteira/capturas/rodada-1` e `rodada-2` (`/`, padrão, vazio, carregando e erro; desktop e celular), sem erro de console nem HTTP. O modo de edição, a mensagem de vazio e a falha só aparecem depois de interagir, então foram conferidos no navegador com o build de produção, no desktop e no celular (375 px).
- Celular — `/?estado=erro` — a mensagem de falha ficava ao lado de Cancelar e Salvar e quebrava em 3 linhas → as mensagens ganharam uma linha só delas, com os botões embaixo, alinhados à direita.
- Erro — depois da falha, o texto tentado reabria selecionado, e qualquer tecla o apagava → o cursor vai para o fim.
- Nenhum clichê G1–G17. Uma ação principal na tela (Anotar, a única em `default`); Salvar fica em `secondary` para não criar um segundo botão primário. Corrigir em `ghost` e `muted-foreground`, para a lista continuar calma com cinco tarefas.
- CI — testes de aceite da #11 — o texto visível "Corrigir" entrava no texto do item ("Responder e-mail do clienteCorrigir") e quebrava os `toHaveText` da lista; um leitor de tela também lia "Corrigir" junto com cada tarefa → o botão virou um ícone de lápis, sem texto dentro do item, com `aria-label` e `Tooltip`. É um ícone funcional (a ação da linha), não decorativo.
- Mantido de propósito: `h-11` nos botões da linha (alvo de toque de 44px do DS, igual à #8 e à #11), apesar do "botões no tamanho padrão" do README do DS. Fica como sugestão de revisão do DS.

### Decisões para a spec técnica
- **Vazio mantém a edição aberta, com mensagem.** Na #11, só espaços no anotar não mostra nada (em sequência é comum apertar Enter de novo). Na correção, fechar em silêncio parecia que a tarefa tinha sido apagada ou salva; a mensagem diz o que fazer. A spec decide se o servidor devolve a mesma mensagem (hoje `ERRO_TAREFA_VAZIA` fala em "anotar").
- **Confirmar sem mudar nada fecha a edição sem chamar o servidor.**
- **A correção de uma tarefa que ainda está entrando** (id `otimista-…`, antes de o servidor confirmar o anotar) não tem para onde ir. A spec decide se o Corrigir fica desabilitado nesse instante ou se a correção espera o id real.
- **Falha da correção quando a pessoa já foi corrigir outra tarefa:** o protótipo reabre a edição da que falhou e fecha a outra. A spec decide se isso basta ou se a mensagem deve ir para fora da linha.

## Técnica

### Visão geral
Corrigir o texto é a primeira **escrita sobre uma tarefa que já existe**. O banco não muda: `tarefas.texto` já tem o check de 1 a 200 caracteres. Entram uma função de domínio, `corrigirTarefa`, que troca o texto num único `UPDATE` restrito ao aparelho dono da tarefa, e a server action `corrigir(id, texto)`. A tela (`lista-de-hoje.tsx` e `item-da-tarefa.tsx`, já prototipados) passa a chamar a action em vez de simular, mostra a correção na hora e a desfaz se o servidor recusar. A regra do texto é a mesma da #11 (`normalizarTexto`). O seletor `?estado=` e os mocks do protótipo saem. Sem tabela nova e sem migração.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `tarefas` (existente) | `texto` | `text` | Sem mudança de schema. O check `tarefas_texto_tamanho` (`char_length(texto) between 1 and 200`) da #8 é a última defesa do CAP-2 (AC-12.3) |
| `tarefas` (existente) | `id`, `aparelho_id`, `dia`, `criada_em` | — | Sem mudança. A correção **não toca** em `criada_em` nem em `dia`, então a tarefa fica no mesmo lugar da lista (AC-12.1) |
| `aparelhos` (existente) | — | — | Sem mudança |

Sem migração nesta story.

### Regras de negócio
- `corrigirTarefa(db, aparelhoId, tarefaId, texto)` em `src/lib/domain/tarefas.ts` — normaliza o texto com `normalizarTexto`; texto vazio devolve `ERRO_CORRECAO_VAZIA` ("Escreva o novo texto ou cancele.") e acima de 200 devolve `ERRO_TAREFA_LONGA`, sem alterar nada. Válido, faz **um único `UPDATE tarefas SET texto = … WHERE id = … AND aparelho_id = … RETURNING …`** (sem transação) e devolve a tarefa com o texto novo, com o mesmo `id` e `criadaEm`. Se nenhuma linha casar (id inexistente, de outro aparelho ou não UUID), devolve `{ ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA }` ("Não encontramos essa tarefa."), sem lançar. Aparelho inválido lança, como em `anotarTarefa`. (AC-12.1, AC-12.3)
- `listarTarefasDeHoje(db, aparelhoId, agora)` em `src/lib/domain/tarefas.ts` — sem mudança: ordena por `criada_em, id`; como a correção não muda `criada_em`, a tarefa corrigida continua na mesma posição depois de recarregar. (AC-12.1)
- `normalizarTexto(texto)` em `src/lib/domain/texto-da-tarefa.ts` (pura) — sem mudança; a tela a usa para validar antes de salvar e `corrigirTarefa` a usa no servidor. (AC-12.3)
- Constantes `ERRO_CORRECAO_VAZIA` e `ERRO_TAREFA_NAO_ENCONTRADA` em `src/lib/domain/texto-da-tarefa.ts` — a mensagem de vazio hoje é local de `item-da-tarefa.tsx`; sobe para o módulo puro para a tela e o servidor terem uma fonte só. (AC-12.3)
- Comportamento da linha em `src/components/hoje/item-da-tarefa.tsx` (tela, não domínio) — Cancelar e Esc fecham a edição sem chamar o servidor e a tarefa fica com o texto de antes; confirmar sem mudança também fecha sem chamar o servidor. (AC-12.2)

### Contratos
- **Leitura:** sem mudança. `src/app/(app)/page.tsx` volta ao formato da #11 (sem `searchParams`): `ListaDeHojeDoAparelho`, dentro do `<Suspense>`, chama `listarTarefasDeHoje(await getDb(), aparelhoId, new Date())` e passa `tarefas` para `ListaDeHoje`.
- **Server action** `corrigir(id, texto)` em `src/app/(app)/actions.ts` → `{ ok: true, tarefa } | { ok: false, erro }` (tipo `ResultadoDeCorrigir`). Lê o cookie do aparelho; **sem cookie válido não cria aparelho nem cookie** e devolve "Não encontramos essa tarefa.". Chama `corrigirTarefa`, converte o `Resultado`, pega a falha do banco com `try/catch` (log sem o texto da pessoa) e termina com `refresh()`. Erros: "Escreva o novo texto ou cancele." · "A tarefa pode ter até 200 caracteres." · "Não encontramos essa tarefa." · "Não deu para salvar a correção. Tente de novo." (falha do banco).
- **Tela:** `ListaDeHoje({ tarefas })` perde a prop `simulacao`. Ao salvar na linha, a tela valida com `normalizarTexto`, mostra o texto novo na hora (`useOptimistic` por id, a tarefa não muda de posição) e chama `corrigir` em `startTransition`, dentro de `try/catch`. Falha (`{ ok: false }` ou rejeição): o texto anterior volta, a edição **reabre com o que a pessoa tentou** (cursor no fim) e aparece a mensagem na linha (`role="alert"`). A rejeição (rede) usa "Não deu para salvar a correção. Confira a conexão e tente de novo.".
- O botão Corrigir fica `disabled` enquanto o id da tarefa é `otimista-…` (o anotar ainda não voltou do servidor).

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `lerEstadoDePreview` e `?estado=` (`padrao`, `vazio`, `carregando`, `erro`) | Removidos. A página não lê `searchParams` |
| `?estado=padrao` (lista de exemplo com "Ligar pro contador"), `TAREFAS_DE_EXEMPLO` | Removidos. O teste anota "Ligar pro contador" pela UI |
| `?estado=carregando` | Fallback do `<Suspense>` (`ListaCarregando`) |
| `?estado=erro`, `ERRO_AO_CORRIGIR`, `ESPERA_DA_SIMULACAO_MS`, `corrigirSimulado` | A falha real: a action devolve `{ ok: false, erro }` ou é rejeitada; a mensagem vem da action ou da constante de conexão da tela |
| Prop `simulacao`, `anotarEmMemoria`, `anotadasEmMemoria` e o estado local `correcoes` | Removidos. A tela sempre chama `anotar` e `corrigir`; a correção otimista usa `useOptimistic` |
| `ERRO_CORRECAO_VAZIA` local em `item-da-tarefa.tsx` | Importado de `src/lib/domain/texto-da-tarefa.ts` |
| `src/lib/mocks/editar-tarefa.ts` | Apagado |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Sem tarefas, "Nada para hoje ainda. Anote a primeira tarefa." (#8); não há o que corrigir. Texto de correção vazio: a edição fica aberta com "Escreva o novo texto ou cancele." |
| Carregando | Fallback do `<Suspense>`: `ListaCarregando` (#8). A correção não tem carregando próprio: o texto novo aparece na hora |
| Erro | Abrir a lista: `src/app/(app)/error.tsx` (#8), sem mudança. Corrigir: mensagem da action na linha (`role="alert"`) com o texto anterior de volta; action rejeitada: mensagem de conexão, com a lista de pé |

### Plano de testes
| AC | Teste de aceite (`e2e/12-editar-tarefa.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-12.1 | `AC-12.1 — Corrige o texto`: anota "Ligar pro contador" e "Revisar a proposta"; clica em "Corrigir “Ligar pro contador”", preenche "Ligar para o contador", aperta Enter; os `listitem` têm `toHaveText(["Ligar para o contador", "Revisar a proposta"])`; recarrega e a ordem e o texto continuam | A tarefa é anotada pela UI no próprio teste; banco zerado antes de cada teste | `describe("corrigirTarefa")`: troca o texto e devolve o mesmo `id` e `criadaEm`; `listarTarefasDeHoje` mantém a posição; texto novo sai sem espaços nas pontas |
| AC-12.2 | `AC-12.2 — Cancela a edição`: anota "Ligar para o contador"; abre Corrigir, digita outro texto e clica em Cancelar (e, em seguida, repete e aperta Esc); o item continua "Ligar para o contador"; recarrega e continua | Tarefa anotada pela UI | — (Cancelar é só da tela; a ausência de chamada ao servidor é coberta pelo recarregar do aceite) |
| AC-12.3 | `AC-12.3 — Não aceita texto vazio`: anota "Ligar para o contador"; abre Corrigir, apaga tudo (e repete só com espaços) e aperta Enter; vê o `role="alert"` "Escreva o novo texto ou cancele.", a edição continua aberta; Cancelar mostra "Ligar para o contador"; recarrega e continua | Tarefa anotada pela UI | `describe("corrigirTarefa")`: vazio e só espaços → `ERRO_CORRECAO_VAZIA`, texto intacto; 201 caracteres → `ERRO_TAREFA_LONGA`, texto intacto; 200 aceito |

Testes extras, sem ID de AC, no mesmo arquivo: `corrigir com a conexão caída não derruba a lista` (anota, `page.route` aborta os `POST`, corrige; o texto antigo volta, a edição reabre com o texto tentado e aparece a mensagem de conexão) e `o Corrigir fica desabilitado enquanto a tarefa ainda está sendo anotada`, quando der para observar. Unidade extra em `describe("corrigirTarefa")`: id inexistente, id não UUID e **tarefa de outro aparelho** → `ERRO_TAREFA_NAO_ENCONTRADA` sem alterar a tarefa do outro; aparelho inválido lança. Nenhum teste usa `page.clock`: nenhum AC depende de tempo.

### Decisões e riscos
- **Um `UPDATE` único com `aparelho_id` no `WHERE`** — a posse da tarefa é checada na própria escrita, sem leitura antes e sem transação (o Neon via HTTP não tem `db.transaction()`). Um aparelho nunca altera tarefa de outro, mesmo conhecendo o id. Vira padrão em `docs/arquitetura.md`.
- **A mensagem de vazio na correção é "Escreva o novo texto ou cancele."** — o `ERRO_TAREFA_VAZIA` da #8 fala em "anotar". `corrigirTarefa` troca a mensagem, e a tela e o servidor leem a mesma constante.
- **Vazio mantém a edição aberta, com mensagem** — segue o protótipo aprovado; fechar em silêncio pareceria que a tarefa foi apagada ou salva (escolha do protótipo, não do piloto).
- **Confirmar sem mudar nada fecha a edição sem chamar o servidor** — segue o protótipo.
- **O Corrigir fica desabilitado enquanto a tarefa é `otimista-…` (escolha do piloto)** — esse id não existe no banco e a correção não teria para onde ir; a janela é de uma ida e volta ao servidor; alternativa: deixar corrigir e esperar o id real, o que exigiria enfileirar a correção atrás do anotar.
- **Falha da correção reabre a edição da tarefa que falhou, na própria linha (escolha do piloto)** — basta para o uso normal; se a pessoa já abriu outra edição, a dela fecha, como no protótipo; alternativa: mensagem fora da linha, sem fechar a outra edição, o que pede um segundo canal de aviso na lista.
- **Correção de tarefa de dia anterior não é bloqueada no servidor (escolha do piloto)** — a lista de hoje só mostra tarefas de hoje e `corrigirTarefa` não filtra por `dia`, para não recusar uma correção feita perto da virada do dia; alternativa: exigir `dia = diaDeHoje(agora)`, que recusaria a tarefa que a pessoa estava editando à meia-noite.
- **Duas abas editando a mesma tarefa** — vale a última gravação; sem controle de versão, aceitável para uma lista pessoal de um aparelho.
- **Seletor `?estado=` e mocks removidos** — como nas #9, #10 e #11: os estados reais são cobertos pelos testes e o seletor em produção esconderia a lista real.
- **Sem dependência de outras stories** — usa só `tarefas` e `aparelhos` da #8 e o módulo `texto-da-tarefa.ts` da #11.
