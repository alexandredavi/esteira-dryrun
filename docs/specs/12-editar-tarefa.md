---
issue: 12
epic: 5
slug: editar-tarefa
status: design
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

<!-- Preenchido por /esteira:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
