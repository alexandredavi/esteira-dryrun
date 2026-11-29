---
issue: 11
epic: 5
slug: anotar-em-sequencia
status: design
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

<!-- Preenchido por /esteira:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
