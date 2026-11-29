---
issue: 11
epic: 5
slug: anotar-em-sequencia
status: spec
---

# #11 — Anotar várias tarefas em sequência

> Épico: #5 Anotar e ajustar tarefas do dia · Gerado por `/esteira:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional sobrecarregada, **quero** anotar várias tarefas seguidas sem tirar a mão do teclado, **para** montar o meu dia em menos de um minuto.

### Contexto

CAP-2: uma tarefa tem só um texto, de 1 a 200 caracteres, sem espaços nas pontas. Texto vazio não cria tarefa. Toda tarefa entra no fim da lista de hoje e o campo fica pronto para a próxima.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-11.1 — O campo fica pronto para a próxima tarefa

```gherkin
Cenário: O campo fica pronto para a próxima tarefa
  Dado que estou na lista de hoje
  Quando anoto Responder e-mail do cliente
  Então o campo fica vazio e com o foco
  E consigo anotar a próxima tarefa em seguida
```

#### AC-11.2 — Novas tarefas entram no fim da lista

```gherkin
Cenário: Novas tarefas entram no fim da lista
  Dado que tenho a tarefa Responder e-mail do cliente
  Quando anoto Revisar a apresentação
  Então Revisar a apresentação aparece depois de Responder e-mail do cliente
```

#### AC-11.3 — Texto vazio não cria tarefa

```gherkin
Cenário: Texto vazio não cria tarefa
  Dado que estou na lista de hoje
  Quando confirmo o campo só com espaços
  Então nenhuma tarefa é criada
```

#### AC-11.4 — Espaços nas pontas são removidos

```gherkin
Cenário: Espaços nas pontas são removidos
  Dado que estou na lista de hoje
  Quando anoto o texto com espaços antes e depois de Pagar boleto
  Então vejo a tarefa Pagar boleto sem os espaços nas pontas
```

#### AC-11.5 — Texto acima de 200 caracteres não é aceito

```gherkin
Cenário: Texto acima de 200 caracteres não é aceito
  Dado que estou na lista de hoje
  Quando tento anotar uma tarefa com 201 caracteres
  Então a tarefa não é criada
  E vejo que o limite é de 200 caracteres
```

### Fora de escopo

- Data, projeto, etiqueta, prioridade ou descrição na tarefa
- Reordenar tarefas

## Design

> **Plano seguido sem rodada de confirmação:** esta etapa foi disparada por outra sessão, sem a pessoa responsável para responder. As escolhas abaixo são a recomendação da etapa, para revisão no PR.

### Rotas
- `/` (Hoje) — a mesma tela da #8 e da #9. A story muda só o campo de anotar e o que acontece depois de confirmar: o campo esvazia e **continua com o foco**, inclusive quando a pessoa confirma pelo botão "Anotar" (no celular, o teclado não fecha). Perto do limite aparece um contador discreto ("183 de 200"). Sem `?estado=`, a lista usa os dados reais do aparelho e a action `anotar` da #8.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-11.1 | `/` ou `/?estado=vazio` | Digite "Responder e-mail do cliente" e clique em **Anotar** (ou Enter): o campo fica vazio e com o cursor piscando. Digite a próxima direto, sem clicar no campo. |
| AC-11.2 | `/` ou `/?estado=vazio` | Anote "Responder e-mail do cliente" e depois "Revisar a apresentação": a segunda aparece embaixo da primeira. Em `/?estado=erro` a lista já começa com "Responder e-mail do cliente". |
| AC-11.3 | `/?estado=vazio` | Digite só espaços e aperte Enter: nenhuma tarefa entra, nenhuma mensagem aparece e o campo volta a ficar limpo, com o foco. |
| AC-11.4 | `/?estado=vazio` | Anote "   Pagar boleto   " (com espaços antes e depois): a lista mostra "Pagar boleto", sem os espaços. |
| AC-11.5 | `/?estado=vazio` | Cole ou digite um texto com 201 caracteres: a partir de 170 aparece o contador, que fica vermelho acima de 200. Ao confirmar, a tarefa **não entra na lista nem por um instante**, o texto fica no campo para ser cortado e aparece "A tarefa pode ter até 200 caracteres." O aviso some quando o texto volta a caber. |

### Estados
| Estado | URL |
|---|---|
| Padrão (dados reais do aparelho, action real) | `/` ou `/?estado=padrao` |
| Vazio (lista em memória, começa sem tarefas; nada vai para o banco) | `/?estado=vazio` |
| Carregando | `/?estado=carregando` |
| Erro ao anotar (lista em memória com 2 tarefas; toda tarefa anotada falha depois de 0,7 s) | `/?estado=erro` |

O erro desta story é o de **anotar**, não o de abrir a lista: a tarefa entra na hora, some quando o servidor recusa e a mensagem aparece abaixo do campo (`role="alert"`), o mesmo padrão dos "Estados reais" da #8. O erro de leitura continua em `src/app/(app)/error.tsx` (#8), sem mudança. Em `/?estado=erro`, dá para ver os dois casos da sequência:
- **Campo vazio quando a falha volta:** o texto volta para o campo e a mensagem é "Não deu para anotar agora. Tente de novo." Enter tenta de novo.
- **A pessoa já está digitando a próxima:** o que ela digita não é apagado. A mensagem diz qual tarefa não entrou: "Não deu para anotar “Ligar para a gráfica”. Tente de novo." (no protótipo da #8, o texto que falhou sobrescrevia o campo e apagava o que a pessoa já tinha digitado).

### Componentes do DS
`Card`, `Input`, `Label` (oculto visualmente), `Button`, `Separator`, `Skeleton`. O contador é um `<p>` com `text-xs tabular-nums` em `muted-foreground` (`destructive` acima de 200), ligado ao campo por `aria-describedby`. Novos: nenhum. Mudam `src/components/hoje/lista-de-hoje.tsx` (foco, limite, contador, falha durante a sequência, prop `simulacao` do protótipo) e `src/app/(app)/page.tsx` (seletor `?estado=`).

### Mocks
`src/lib/mocks/anotar-em-sequencia.ts` — o seletor `?estado=`, as 2 tarefas de `?estado=erro`, a mensagem de falha simulada, o tempo da simulação e o **limite de 200 caracteres usado no cliente**. `ListaDeHoje` ganhou a prop `simulacao` (`"memoria"` anota só na aba; `"falha"` simula o servidor recusando). Sem `?estado=`, nada é simulado: a lista e a action são as da #8. O /esteira:dev troca por dados reais.

### Autocrítica visual
Capturas em `.esteira/capturas/rodada-1` (`/`, vazio, carregando e erro; desktop e celular), sem erro de console nem HTTP. O contador, o aviso de limite e as falhas só aparecem depois de digitar, então foram conferidos no navegador, no desktop e no celular (375 px), com o build de produção.
- Nenhum clichê G1–G17 encontrado. Uma ação principal (Anotar), uma cor de destaque, nenhum card novo, nenhum ícone, nenhuma exclamação.
- Calma: o contador só aparece a partir de 170 caracteres e fica em `muted-foreground`. Ele só fica vermelho quando o texto já não cabe, então o uso normal do campo não ganha nenhum elemento.
- Celular: o aviso de falha e o contador dividem a linha abaixo do campo sem cortar. Uma tarefa de 200 caracteres sem espaço quebra a linha em vez de vazar (`wrap-break-word` no texto do item).
- Mantido de propósito: `h-11 px-4` no campo e no botão (herdado da #8, para o alvo de toque de 44px do DS). Ele diverge do "botões no tamanho padrão" do README do DS; fica como sugestão de revisão do DS, sem mudar nesta story.
- Sem segunda rodada: nada mudou depois da primeira.

### Decisões para a spec técnica
- **O limite no cliente está duplicado.** O servidor já aplica 1 a 200 em `normalizarTexto` (`src/lib/domain/tarefas.ts`), mas o client component não pode importar esse arquivo, que traz o Drizzle e o schema. O protótipo copiou `200` e a mensagem para o mock. A spec decide de onde o cliente lê a regra (ex.: um módulo puro com `TAMANHO_MAXIMO_DA_TAREFA`, `ERRO_TAREFA_LONGA` e `normalizarTexto`, usado pelo domínio e pela tela), para a regra não ficar em dois lugares.
- **Acima de 200, o cliente bloqueia antes da atualização otimista.** Sem isso, a tarefa longa apareceria na lista por um instante e sumiria quando o servidor recusasse, e o AC-11.5 diz que ela não é criada. Sem `maxLength` no campo: ele cortaria em silêncio um texto colado e criaria uma tarefa diferente da que a pessoa escreveu.
- **Só espaços não mostra mensagem.** Em sequência, é comum apertar Enter de novo com o campo vazio. Uma bronca nessa hora vai contra o "Acolhedora" do DS. A mensagem "Escreva a tarefa antes de anotar." continua só no servidor.
- **Bug conhecido que afeta esta story (achado Importante do review do PR #23, ainda no main):** em `lista-de-hoje.tsx`, `await anotar(limpo)` fica sem `try/catch`. Se a action for **rejeitada** (rede caiu, servidor fora do ar), e não só devolver `{ ok: false }`, a exceção sobe para o `error.tsx`: a lista inteira some e o texto já limpo do campo se perde. Anotando em sequência, uma queda leva junto tudo o que estava sendo digitado. O protótipo **não corrige** isso: `?estado=erro` simula a action devolvendo `{ ok: false }`, não a rejeição. A spec técnica precisa decidir o tratamento (tratar a rejeição como a falha da action, com a mesma mensagem) e o teste de aceite que o cobre.

## Técnica

### Visão geral
O servidor já faz o que os ACs pedem desde a #8: `anotarTarefa` tira os espaços, recusa vazio e mais de 200 caracteres e grava no fim da lista. O que muda é a **tela**: o campo devolve o foco depois de anotar, valida o texto antes da atualização otimista e trata a falha sem apagar o que a pessoa já digita. Para a tela usar a mesma regra do servidor sem duplicar o limite, `normalizarTexto` e as suas constantes saem de `src/lib/domain/tarefas.ts` (que importa o Drizzle) para um módulo de domínio puro, `src/lib/domain/texto-da-tarefa.ts`, importável por client component. A story também corrige o achado Importante do review do PR #23: a action **rejeitada** (rede caiu) deixa de derrubar a lista. Sem tabela nova, sem migração e sem action nova. O seletor `?estado=` e os mocks do protótipo saem.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `tarefas` (existente) | `texto` | `text` | Sem mudança. O check `tarefas_texto_tamanho` (`char_length(texto) between 1 and 200`) da #8 já garante o CAP-2 no banco (AC-11.3, AC-11.5) |
| `tarefas` (existente) | `criada_em` | `timestamptz` | Sem mudança. Continua definindo a ordem da lista: a tarefa nova entra no fim (AC-11.2) |
| `aparelhos` (existente) | — | — | Sem mudança |

Sem migração nesta story.

### Regras de negócio
- `normalizarTexto(texto)` em `src/lib/domain/texto-da-tarefa.ts` — função pura (**movida** de `src/lib/domain/tarefas.ts`, sem mudar o comportamento): tira os espaços das pontas; devolve `{ ok: false, erro: ERRO_TAREFA_VAZIA }` ("Escreva a tarefa antes de anotar.") se ficar vazio e `{ ok: false, erro: ERRO_TAREFA_LONGA }` ("A tarefa pode ter até 200 caracteres.") se passar de `TAMANHO_MAXIMO_DA_TAREFA` (200). O arquivo exporta também essas três constantes e o tipo `Resultado<T>` (**movido** de `tarefas.ts`, que passa a importá-lo daqui; assim os dois arquivos não se importam mutuamente), e **não importa** `drizzle-orm`, `@/db` nem nada do servidor, para a tela usar a mesma regra. (AC-11.3, AC-11.4, AC-11.5)
- `anotarTarefa(db, aparelhoId, texto, agora)` em `src/lib/domain/tarefas.ts` — sem mudança de comportamento: passa a importar `normalizarTexto` de `texto-da-tarefa.ts`, grava o texto já normalizado no fim da lista de hoje e não grava nada se a regra recusar. É a defesa do servidor: a validação da tela é só para a pessoa ver a mensagem na hora. (AC-11.2, AC-11.3, AC-11.4, AC-11.5)
- `listarTarefasDeHoje(db, aparelhoId, agora)` em `src/lib/domain/tarefas.ts` — sem mudança: ordena por `criada_em, id`, então quem foi anotada depois aparece depois. (AC-11.2)
- Comportamento do campo em `src/components/hoje/lista-de-hoje.tsx` (tela, não domínio) — ao confirmar, devolve o foco ao campo (`ref.focus()`), também quando a confirmação vem do botão "Anotar"; com o texto válido, esvazia o campo **antes** de chamar a action, para a próxima tarefa poder ser digitada enquanto a anterior grava. (AC-11.1)

### Contratos
- **Leitura:** sem mudança. `src/app/(app)/page.tsx` volta ao formato da #9/#10: a página não recebe `searchParams`; `ListaDeHojeDoAparelho` (dentro do `<Suspense>`) lê o cookie e chama `listarTarefasDeHoje(await getDb(), aparelhoId, new Date())`, passando `tarefas: Tarefa[]` para `ListaDeHoje`.
- **Server action:** `anotar(texto)` em `src/app/(app)/actions.ts`, sem mudança → `{ ok: true, tarefa } | { ok: false, erro }` · erros: "Escreva a tarefa antes de anotar." · "A tarefa pode ter até 200 caracteres." · "Não deu para anotar agora. Tente de novo." (falha do banco, no log sem o texto da tarefa).
- **Tela** `ListaDeHoje({ tarefas })` (perde a prop `simulacao` do protótipo). Ao confirmar:
  1. Devolve o foco ao campo.
  2. `normalizarTexto(texto)`. Se `erro === ERRO_TAREFA_VAZIA`: esvazia o campo, sem mensagem e sem chamar a action (AC-11.3). Se for outro erro (o do limite): mostra a mensagem abaixo do campo (`role="alert"`, `aria-invalid` no campo), mantém o texto e **não** faz a atualização otimista (AC-11.5).
  3. Se válido: esvazia o campo, limpa a mensagem e, dentro de `startTransition`, adiciona a tarefa otimista com o texto **normalizado** (AC-11.4) e chama `anotar`. A chamada fica em `try/catch`: uma rejeição (rede, servidor fora do ar) vira a falha `"Não deu para anotar agora. Confira a conexão e tente de novo."`, em vez de subir para o `error.tsx`.
  4. Na falha (`{ ok: false }` ou rejeição): a tarefa otimista some. Se o campo estiver vazio, o texto volta para ele e a mensagem é a da falha. Se a pessoa já digita a próxima, o campo não é tocado e a mensagem diz qual tarefa não entrou: `Não deu para anotar “<texto>”. Tente de novo.`
  - **Contador:** a partir de 170 caracteres (já sem os espaços das pontas), `"<n> de 200"` em `text-xs tabular-nums`, `muted-foreground` até 200 e `destructive` acima, ligado ao campo por `aria-describedby`. O 170 é constante da tela (não é regra de negócio); o 200 vem de `TAMANHO_MAXIMO_DA_TAREFA`.
  - O aviso do limite some quando o texto volta a caber; o aviso de falha fica até a próxima tarefa entrar.
  - Sem `maxLength` no campo (ver Decisões).

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `lerEstadoDePreview` e `?estado=` (`padrao`, `vazio`, `carregando`, `erro`) | Removidos. A página não lê `searchParams` |
| `?estado=vazio` (lista em memória) | Navegador sem cookie ou sem tarefas hoje: `listarTarefasDeHoje` devolve `[]` |
| `?estado=carregando` | Fallback do `<Suspense>` (`ListaCarregando`) |
| `?estado=erro`, `TAREFAS_DE_EXEMPLO`, `ERRO_AO_ANOTAR`, `ESPERA_DA_SIMULACAO_MS` | A falha real: a action devolve `{ ok: false, erro }` ou é rejeitada (pega no `try/catch`) |
| Prop `simulacao` (`"memoria"`, `"falha"`) e `anotarSimulado` em `lista-de-hoje.tsx` | Removidos. A tela sempre chama a action `anotar` |
| `LIMITE_DE_CARACTERES` e `MENSAGEM_DO_LIMITE` | `TAMANHO_MAXIMO_DA_TAREFA`, `ERRO_TAREFA_LONGA` e `normalizarTexto` de `src/lib/domain/texto-da-tarefa.ts` |
| `CONTADOR_A_PARTIR_DE` | Constante local de `lista-de-hoje.tsx` |
| `src/lib/mocks/anotar-em-sequencia.ts` | Apagado (e a pasta `src/lib/mocks/`, que fica vazia) |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | `listarTarefasDeHoje` devolve `[]`: campo "Anote uma tarefa" com foco e "Nada para hoje ainda. Anote a primeira tarefa." |
| Carregando | Fallback do `<Suspense>`: `ListaCarregando` e o `Skeleton` da data |
| Erro | Abrir a lista: `src/app/(app)/error.tsx` da #8, sem mudança. Anotar: a mensagem da action abaixo do campo (`role="alert"`); action rejeitada: "Não deu para anotar agora. Confira a conexão e tente de novo.", com a lista de pé e o texto preservado (no campo, se ele estiver vazio, ou citado na mensagem) |

### Plano de testes
| AC | Teste de aceite (`e2e/11-anotar-em-sequencia.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-11.1 | `AC-11.1 — O campo fica pronto para a próxima tarefa`: preenche "Nova tarefa" com "Responder e-mail do cliente" e **clica** em "Anotar"; espera o campo com valor `""` e `toBeFocused()`; digita "Revisar a apresentação" com `page.keyboard.type` (sem clicar no campo) e Enter; vê as duas na lista "Tarefas de hoje" | Contexto novo, banco zerado; abrir `/` é "estar na lista de hoje" | — (foco é comportamento da tela, coberto pelo aceite) |
| AC-11.2 | `AC-11.2 — Novas tarefas entram no fim da lista`: anota "Responder e-mail do cliente", espera o item, anota "Revisar a apresentação"; os `listitem` da lista têm `toHaveText(["Responder e-mail do cliente", "Revisar a apresentação"])`; recarrega a página e a ordem continua (vem do servidor) | A primeira tarefa é anotada pela UI no próprio teste | `listarTarefasDeHoje` ordena por `criada_em` (já existe); `anotarTarefa` entra no fim da lista (já existe) |
| AC-11.3 | `AC-11.3 — Texto vazio não cria tarefa`: preenche só espaços e aperta Enter; continua vendo "Nada para hoje ainda. Anote a primeira tarefa.", nenhum `role="alert"` e o campo vazio; recarrega e a lista segue vazia | Contexto novo, banco zerado | `normalizarTexto` com `""` e só espaços → `ERRO_TAREFA_VAZIA`; `anotarTarefa` com só espaços não grava aparelho nem tarefa (já existe) |
| AC-11.4 | `AC-11.4 — Espaços nas pontas são removidos`: anota `"   Pagar boleto   "`; o item tem o texto exato "Pagar boleto"; recarrega e continua "Pagar boleto" (gravado sem os espaços) | Contexto novo, banco zerado | `normalizarTexto` tira os espaços das pontas; `anotarTarefa` grava o texto normalizado (já existe) |
| AC-11.5 | `AC-11.5 — Texto acima de 200 caracteres não é aceito`: preenche um texto de 201 caracteres e aperta Enter; vê o `role="alert"` "A tarefa pode ter até 200 caracteres.", a lista continua vazia e o campo continua com os 201 caracteres; recarrega e a lista segue vazia | Contexto novo, banco zerado; o texto de 201 caracteres é montado no teste | `normalizarTexto` aceita 200 e recusa 201 (já existe, muda de arquivo); `anotarTarefa` com 201 não grava nada (já existe) |

Teste extra, sem ID de AC (corrige o achado do PR #23), no mesmo arquivo: `anotar com a conexão caída não derruba a lista`: anota "Responder e-mail do cliente"; depois `page.route` aborta os `POST` da página, anota "Pagar boleto" e confere que a lista continua com "Responder e-mail do cliente", que "Pagar boleto" voltou para o campo e que aparece a mensagem de conexão. Nenhum teste usa `page.clock`: nenhum AC depende de tempo.

Unidade: o `describe("normalizarTexto")` sai de `src/lib/domain/tarefas.test.ts` para `src/lib/domain/texto-da-tarefa.test.ts`, com os mesmos casos. Os testes de aceite da #8 e da #9 continuam passando sem mudança (o rótulo "Nova tarefa", a frase de vazio e o botão "Anotar" ficam).

### Decisões e riscos
- **Regra do texto num módulo de domínio puro** — `src/lib/domain/tarefas.ts` importa o Drizzle e o schema, e uma tela não pode trazê-los para o navegador (nem pela camada). Separar `normalizarTexto` e as constantes em `texto-da-tarefa.ts` deixa uma fonte só para a tela e o servidor, em vez do limite copiado que o protótipo usou. Vira padrão em `docs/arquitetura.md`. **`normalizarTexto(texto)` não recebe o `db`, de propósito**: ela não toca no banco e roda no navegador. O `spec-check` reprova o item "função de domínio recebe o `db` primeiro" por isso; um `db` fictício só para passar no check impediria a tela de usar a regra. O `describe("normalizarTexto")` continua existindo, então a rastreabilidade de regras segue valendo.
- **A tela valida antes da atualização otimista** — sem isso, uma tarefa de 201 caracteres apareceria na lista e sumiria um instante depois, e o AC-11.5 diz que ela não é criada. O servidor continua validando (o cliente pode ser contornado), e o banco tem o check.
- **Sem `maxLength` no campo** — ele cortaria em silêncio um texto colado com mais de 200 caracteres, e a tarefa gravada seria diferente da escrita, sem a pessoa ver o aviso do AC-11.5.
- **Só espaços não mostra mensagem** — em sequência é comum apertar Enter de novo com o campo vazio, e uma bronca nessa hora contraria o "Acolhedora" do DS. A mensagem "Escreva a tarefa antes de anotar." continua só na action, para quem a chamar direto.
- **Corrige o achado Importante do PR #23 nesta story** — com o `await anotar()` sem `try/catch`, uma action rejeitada sobe para o `error.tsx`: a lista inteira some e o texto já limpo se perde. Anotar em sequência multiplica o estrago, então a correção é parte do que esta story entrega, com teste de aceite próprio. A mensagem de conexão é diferente da do servidor porque a causa e o que fazer são diferentes; ela fica na tela porque um arquivo `"use server"` só exporta funções assíncronas.
- **A falha não sobrescreve o que a pessoa digita** — o protótipo da #8 devolvia o texto ao campo sempre. Em sequência, isso apagaria a próxima tarefa já em digitação. A mensagem cita a tarefa que não entrou.
- **Ordem em sequência** — o Next executa as server actions de um mesmo cliente uma de cada vez, na ordem em que foram disparadas, então `criada_em` cresce na ordem em que a pessoa anotou. **Risco:** duas tarefas com o mesmo `agora` (mesmo milissegundo) seriam desempatadas pelo `id` (UUID aleatório). Com uma ida e volta ao servidor entre elas, isso não acontece no uso real; se acontecer, a correção é desempatar por uma sequência, numa story futura.
- **Seletor `?estado=` e mocks removidos** — como na #9 e na #10: os estados reais (Suspense, `error.tsx`, navegador sem cookie, falha da action) são cobertos pelos testes, e o seletor em produção esconderia a lista real.
- **Sem dependência de outras stories** — usa só o que a #8 e a #9 entregaram.
