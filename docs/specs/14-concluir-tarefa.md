---
issue: 14
epic: 6
slug: concluir-tarefa
status: spec
---

# #14 — Marcar e desmarcar uma tarefa como feita

> Épico: #6 Concluir e ver o que falta · Gerado por `/esteira:backlog`. Cada etapa seguinte preenche a sua seção.

## Produto

### User story

**Como** profissional sobrecarregada, **quero** marcar uma tarefa como feita e desmarcar se me enganar, **para** saber o que já resolvi e o que ainda está pendente.

### Contexto

CAP-3: uma tarefa está pendente ou feita, e marcar e desmarcar são o mesmo gesto. As pendentes aparecem primeiro e as feitas ficam abaixo, atenuadas, até o fim do dia. Concluir não dispara som, animação longa, pontos nem conquistas.

### Critérios de aceite

<!-- Cada critério tem um ID estável AC-<issue>.<n>. Os testes E2E referenciam esse ID no título. Não renumere. -->

#### AC-14.1 — Marca uma tarefa como feita

```gherkin
Cenário: Marca uma tarefa como feita
  Dado que tenho as tarefas pendentes Pagar boleto e Revisar a apresentação
  Quando marco Pagar boleto como feita
  Então Pagar boleto aparece abaixo das pendentes, atenuada
  E Revisar a apresentação continua no topo da lista
```

#### AC-14.2 — Desmarca uma tarefa feita

```gherkin
Cenário: Desmarca uma tarefa feita
  Dado que Pagar boleto está feita
  Quando desmarco Pagar boleto
  Então Pagar boleto volta para as pendentes
```

#### AC-14.3 — Concluir não gera distração

```gherkin
Cenário: Concluir não gera distração
  Dado que tenho a tarefa pendente Pagar boleto
  Quando marco Pagar boleto como feita
  Então não ouço som
  E não vejo pontos, conquistas nem animação longa
```

#### AC-14.4 — Conclusão continua ao voltar

```gherkin
Cenário: Conclusão continua ao voltar
  Dado que marquei Pagar boleto como feita hoje
  Quando fecho e abro o Pauta de novo no mesmo dia
  Então Pagar boleto continua feita
```

### Fora de escopo

- Contador de progresso do dia
- Histórico de tarefas feitas em dias anteriores

## Design

> Plano confirmado pela pessoa responsável antes da construção: as feitas ficam no fim da **mesma lista**, sem título nem divisor.

### Rotas
- `/` (Hoje) — a mesma tela da #8, #11, #12 e #13. Cada tarefa ganha, à esquerda do texto, uma **caixa de marcar** redonda (`Checkbox`, 20px, área de toque de 44px, nome acessível "Marcar “…” como feita"). Marcar e desmarcar são o mesmo toque. Ao marcar, a tarefa vai **na hora** para baixo das pendentes, com o texto em `muted-foreground` e riscado, e a caixa fica preenchida com a primária e o check. Não há som, animação, pontos nem mensagem. Desmarcar devolve a tarefa ao lugar dela entre as pendentes (na ordem em que foram anotadas). As pendentes e as feitas ficam, cada grupo, na ordem em que foram anotadas. O foco acompanha a caixa da tarefa, que mudou de lugar. Lápis e lixeira continuam disponíveis nas feitas. Sem `?estado=`, a lista, o anotar, o corrigir e o remover são os reais; **a marcação fica guardada neste navegador** (`localStorage`), porque ainda não há action de concluir.

### Como ver cada critério
| AC | Onde | Como |
|---|---|---|
| AC-14.1 | `/?estado=padrao` | Toque na caixa de "Pagar boleto" (a primeira): ela desce para baixo de "Buscar o Theo na natação às 17h40", riscada e atenuada, logo acima de "Ligar para a farmácia de manipulação" (já feita). "Revisar a apresentação" passa a ser a primeira da lista. |
| AC-14.2 | `/?estado=padrao` | Toque de novo na caixa de "Pagar boleto" (ou na de "Ligar para a farmácia de manipulação", que já abre feita): a tarefa volta para as pendentes, no lugar em que foi anotada. |
| AC-14.3 | `/?estado=padrao` | Marque qualquer tarefa: a mudança é imediata, sem som, animação, pontos, conquistas ou aviso. Só a caixa e o texto mudam. |
| AC-14.4 | `/` ou `/?estado=padrao` | Marque "Pagar boleto", feche a aba e abra o endereço de novo: ela continua feita, abaixo das pendentes. (No protótipo, a marcação fica no `localStorage` deste navegador. Para recomeçar, desmarque ou limpe os dados do site.) |

### Estados
| Estado | URL |
|---|---|
| Real (dados do aparelho; anotar, corrigir e remover reais; a marcação fica neste navegador) | `/` |
| Padrão (lista de exemplo em memória: "Pagar boleto" e "Revisar a apresentação" pendentes, "Ligar para a farmácia de manipulação" já feita) | `/?estado=padrao` |
| Vazio (lista em memória que começa sem tarefas; anote e marque sem banco) | `/?estado=vazio` |
| Carregando | `/?estado=carregando` |
| Erro ao marcar (lista de exemplo; toda marcação e desmarcação falha) | `/?estado=erro` |

O erro desta story é o de **gravar a marcação**: a tarefa muda de lugar na hora e, quando o servidor recusa (simulado em 0,7 s), volta para onde estava com a mensagem "Não deu para marcar “Pagar boleto” como feita. Tente de novo." (ou "Não deu para desmarcar “…”. Tente de novo.") numa linha só dela, embaixo do texto (`role="alert"`, `text-destructive`, a mesma linha da falha de remover da #13). Marcar de novo tira a mensagem. O erro de abrir a lista continua no `src/app/(app)/error.tsx` (#8).

### Componentes do DS
`Checkbox` (novo no projeto, do catálogo do shadcn, via `npx shadcn@4.23.1 add checkbox`: é o controle de "pendente ou feita" e já anuncia o estado para leitores de tela). Na linha ele usa `size-5 rounded-md` (fica redondo), a borda em `muted-foreground/60` quando vazio e a área de toque ampliada para 44px (`after:-inset-3`), como o DS pede para os itens da lista. Continuam `Button` `ghost` com lápis e lixeira, `Tooltip` e `Sonner`, das #12 e #13. Novos componentes próprios: nenhum. Mudam `src/components/hoje/item-da-tarefa.tsx` (a caixa, o texto atenuado e riscado, e a prop `avisoDeRemocao` virou `aviso`, que serve à remoção e à marcação), `src/components/hoje/lista-de-hoje.tsx` (ordem pendentes → feitas, marcar e desmarcar, foco e a prop `simulacao` do protótipo) e `src/app/(app)/page.tsx` (seletor `?estado=`).

### Mocks
`src/lib/mocks/concluir-tarefa.ts` — o seletor `?estado=`, as 5 tarefas de exemplo (com "Pagar boleto" e "Revisar a apresentação"), a tarefa que já abre feita, a chave do `localStorage`, o atraso da falha simulada e as mensagens de falha. `ListaDeHoje` voltou a ter a prop `simulacao` (`"memoria"` anota, corrige e remove só na aba; `"falha"` faz isso e, além disso, toda marcação falha) e ganhou `feitasIniciais`. A marcação, em `/`, `padrao` e `vazio`, vai para o `localStorage` do navegador (um mapa id → feita), para o AC-14.4 aparecer depois de fechar e abrir. Nada vai para o banco. O /esteira:dev troca por dados reais.

### Autocrítica visual
Capturas em `.esteira/capturas/rodada-1` e `rodada-2` (`/`, padrão, vazio, carregando e erro, mais os roteiros "marcar Pagar boleto" e "erro ao marcar"; desktop e celular), sem erro de console nem HTTP.
- Caixa vazia — a borda `input` padrão do Checkbox ficava quase invisível sobre o card branco (contraste abaixo de 3:1 para controle de interface) e a lista parecia não ter o que marcar → borda em `muted-foreground/60`. A caixa marcada continua na primária.
- Nenhum clichê G1–G17. Uma ação principal na tela (Anotar, o único `Button` padrão). A primária aparece também nos checks das feitas, que é o uso que o DS reserva para ela ("check de tarefa feita"). Concluir não comemora (princípio "Feito é visível, não barulhento"): sem animação, toast nem contador (o contador é a #15).
- O roteiro de captura compartilha o `localStorage` entre as capturas da mesma rodada, então a ordem das capturas muda o que aparece marcado. Não afeta quem revisa no preview.

### Decisões para a spec técnica
- **Onde guardar a conclusão.** O protótipo usa o `localStorage` e um mapa id → feita. O dado real precisa ficar na tarefa, no banco, junto com o aparelho, como o resto da lista. A spec decide o campo (ex.: `feitaEm`, que também serve à regra "até o fim do dia" e à #16).
- **Ordem das feitas.** O protótipo mantém as feitas na ordem em que foram anotadas, e não na ordem em que foram marcadas. A spec confirma.
- **Recarregar a página.** As marcações do `localStorage` só entram depois da hidratação, então a tarefa feita aparece como pendente por um instante ao recarregar. Com o dado real, ela já vem feita do servidor.
- **Marcar uma tarefa que ainda está entrando** (id `otimista-…`): a caixa fica desabilitada nesse instante, como o lápis e a lixeira.
- **Corrigir ou remover uma feita** continua valendo: a tarefa continua feita depois de corrigida.

## Técnica

### Visão geral
Marcar e desmarcar viram um dado da tarefa: uma coluna nova, `feita_em`, nullable (nula = pendente). Entram a função de domínio `marcarTarefa`, que grava a marcação num único `UPDATE` restrito ao aparelho dono, e a server action `marcar(id, feita)`. `listarTarefasDeHoje` passa a devolver as pendentes primeiro e as feitas depois, cada grupo na ordem em que foram anotadas, e `Tarefa` ganha `feitaEm`. A tela mostra a mudança na hora (`useOptimistic`) e desfaz se o servidor falhar. "Até o fim do dia" já vem da regra de hoje (`dia`): no dia seguinte a tarefa deixa de aparecer em Hoje, e a regra de pendências de ontem é da #16. O `localStorage`, o seletor `?estado=` e o mock saem.

### Modelo de dados
| Tabela | Coluna | Tipo | Regras |
|---|---|---|---|
| `tarefas` (existente) | `feita_em` (nova) | `timestamptz` | Nullable, sem default: migração aditiva. Nulo = pendente; preenchido = feita, com o instante da marcação em UTC. Sem índice novo (a lista já filtra por `tarefas_aparelho_dia_idx`) |
| `aparelhos` (existente) | — | — | Sem mudança |

Migração gerada por `npm run db:generate`: `ALTER TABLE "tarefas" ADD COLUMN "feita_em" timestamp with time zone;`.

### Regras de negócio
- `marcarTarefa(db, aparelhoId, tarefaId, feita, agora)` em `src/lib/domain/tarefas.ts` — faz **um único `UPDATE tarefas SET feita_em = … WHERE id = … AND aparelho_id = … RETURNING …`** (sem transação). `feita = true` grava `coalesce(feita_em, agora)`, então marcar uma tarefa já feita mantém o instante original; `feita = false` grava `null`. Devolve `{ ok: true, valor: Tarefa }` com `feitaEm` em ISO. Se nenhuma linha casar (id inexistente, de outro aparelho, já removida ou não UUID), devolve `{ ok: false, erro: ERRO_TAREFA_NAO_ENCONTRADA }`, sem lançar. Aparelho inválido lança. `texto`, `criada_em` e `dia` não mudam. (AC-14.1, AC-14.2)
- `listarTarefasDeHoje(db, aparelhoId, agora)` em `src/lib/domain/tarefas.ts` — passa a ordenar as pendentes antes das feitas (`feita_em is not null`), e dentro de cada grupo por `criada_em`, `id`; devolve `feitaEm` (ISO ou `null`). Como a consulta é por `dia`, a marcação continua ao fechar e abrir no mesmo dia. (AC-14.1, AC-14.2, AC-14.4)
- Comportamento da tela em `src/components/hoje/lista-de-hoje.tsx` (tela, não domínio) — marcar e desmarcar são o mesmo toque na caixa: a tarefa muda de grupo na hora, sem som, animação, pontos, conquistas nem aviso; a tela reordena com a mesma regra (pendentes, depois feitas, cada grupo por `criadaEm`). O foco acompanha a caixa. (AC-14.1, AC-14.2, AC-14.3)
- Corrigir e remover não mexem em `feita_em`: `corrigirTarefa` e `removerTarefa` seguem como estão, e a tarefa corrigida continua feita. (AC-14.4)

### Contratos
- **Leitura:** `listarTarefasDeHoje(await getDb(), aparelhoId, new Date())` → `ListaDeHoje` via `src/app/(app)/page.tsx` (formato da #11 a #13, sem `searchParams`), dentro do `<Suspense>`.
- **Tipo** `Tarefa` em `src/lib/types/tarefa.ts` ganha `feitaEm: string | null` (ISO 8601 UTC). `anotarTarefa`, `corrigirTarefa` e a tela passam a preencher o campo (`null` ao anotar).
- **Server action** `marcar(id, feita)` em `src/app/(app)/actions.ts` → `{ ok: true, tarefa } | { ok: false, erro }` (tipo `ResultadoDeMarcar`). Lê o cookie do aparelho; **sem cookie válido não cria aparelho nem cookie** e devolve "Não encontramos essa tarefa.". Chama `marcarTarefa`, converte o `Resultado`, pega a falha do banco com `try/catch` (log sem o texto da pessoa) e termina com `refresh()`. Erros: "Não encontramos essa tarefa." · "Não deu para marcar agora. Tente de novo." (falha do banco). A tela mostra no lugar a mensagem do protótipo, com o texto da tarefa: "Não deu para marcar “…” como feita. Tente de novo." ou "Não deu para desmarcar “…”. Tente de novo.".
- **Tela:** `ListaDeHoje({ tarefas })` perde a prop `simulacao` e `feitasIniciais`. A marcação usa `useOptimistic` por id e chama `marcar` em `startTransition`, dentro de `try/catch`. Falha (`{ ok: false }` ou rejeição): a tarefa volta ao grupo de antes e a mensagem aparece na linha (`role="alert"`, `text-destructive`, a mesma linha da falha de remover); marcar de novo tira a mensagem. A caixa fica `disabled` enquanto o id é `otimista-…`. `item-da-tarefa.tsx` ganha a caixa (`Checkbox`, que já está em `src/components/ui/checkbox.tsx`), o texto atenuado e riscado nas feitas, e a prop `avisoDeRemocao` vira `aviso`.

### Troca dos mocks
| Mock do protótipo | Vira |
|---|---|
| `lerEstadoDePreview` e `?estado=` (`padrao`, `vazio`, `carregando`, `erro`) | Removidos. A página não lê `searchParams` |
| `?estado=padrao` (tarefas de exemplo) e `?estado=vazio` | Removidos. O teste anota as tarefas pela UI |
| `?estado=carregando` | Fallback do `<Suspense>` (`ListaCarregando`) |
| `?estado=erro` e as mensagens de falha | A falha real da action; a mensagem com o texto da tarefa é montada na tela |
| Chave do `localStorage` (mapa id → feita) e `feitasIniciais` | Removidos. A marcação é `feita_em` no banco, e a tarefa já vem feita do servidor (some o flash de pendente na hidratação) |
| Prop `simulacao` e o estado em memória | Removidos. A tela sempre chama `anotar`, `corrigir`, `remover` e `marcar` |
| `src/lib/mocks/concluir-tarefa.ts` | Apagado |

### Estados reais
| Estado | Como aparece com dados reais |
|---|---|
| Vazio | Sem tarefas, "Nada para hoje ainda. Anote a primeira tarefa." (#8). Uma lista só com feitas não é vazia: mostra as feitas |
| Carregando | Fallback do `<Suspense>`: `ListaCarregando` (#8). Marcar não tem carregando próprio: a tarefa muda de lugar na hora |
| Erro | Abrir a lista: `src/app/(app)/error.tsx` (#8), sem mudança. Marcar ou desmarcar: a tarefa volta ao grupo de antes com a mensagem na linha (`role="alert"`); action rejeitada: mensagem de conexão, com a lista de pé |

### Plano de testes
| AC | Teste de aceite (`e2e/14-concluir-tarefa.spec.ts`) | Como preparar o "Dado" | Unidade (Vitest) |
|---|---|---|---|
| AC-14.1 | `AC-14.1 — Marca uma tarefa como feita`: marca "Pagar boleto"; os `listitem` ficam "Revisar a apresentação", "Pagar boleto"; a caixa de "Pagar boleto" está marcada e "Revisar a apresentação" continua no topo | Anota "Pagar boleto" e "Revisar a apresentação" pela UI; banco zerado antes de cada teste | `describe("marcarTarefa")`: grava `feitaEm`, devolve a tarefa com o mesmo `texto` e `criadaEm`; marcar de novo mantém o `feitaEm`; `listarTarefasDeHoje` põe as feitas depois das pendentes, cada grupo por `criadaEm` |
| AC-14.2 | `AC-14.2 — Desmarca uma tarefa feita`: marca e desmarca "Pagar boleto"; ela volta para o lugar em que foi anotada, entre as pendentes | Tarefas anotadas pela UI e "Pagar boleto" marcada pela UI | `describe("marcarTarefa")`: `feita = false` zera `feitaEm` e a tarefa volta à posição por `criadaEm`; id inexistente, não UUID, removida e **tarefa de outro aparelho** → `ERRO_TAREFA_NAO_ENCONTRADA` sem alterar a do outro; aparelho inválido lança |
| AC-14.3 | `AC-14.3 — Concluir não gera distração`: ao marcar, nenhum `audio`/`video` toca, não há `role="status"` nem aviso do Sonner, e o texto da página não ganha pontos nem conquistas; só a caixa e o texto mudam | "Pagar boleto" anotada pela UI | — (é comportamento só da tela; sem regra de domínio) |
| AC-14.4 | `AC-14.4 — Conclusão continua ao voltar`: marca "Pagar boleto", recarrega a página e ela continua feita, abaixo das pendentes | Tarefas anotadas e marcada pela UI; "fechar e abrir" é o `reload`, com a hora real do servidor | `describe("listarTarefasDeHoje")`: a tarefa feita hoje vem com `feitaEm` em outra chamada no mesmo dia; `describe("marcarTarefa")`: corrigir uma feita (`corrigirTarefa`) não zera `feitaEm` |

Testes extras, sem ID de AC, no mesmo arquivo: `marcar com a conexão caída devolve a tarefa ao lugar` (`page.route` aborta os `POST`, marca; a tarefa volta ao grupo de antes com a mensagem de falha) e `a caixa fica desabilitada enquanto a tarefa ainda está sendo anotada`, quando der para observar. Nenhum teste de aceite depende de hora do servidor.

### Decisões e riscos
- **A conclusão fica no banco, em `feita_em timestamptz` nullable** — segue a recomendação do protótipo ("ex.: `feitaEm`"): serve ao "feita ou pendente" e guarda quando, útil à #15 e à #16; uma migração aditiva. Alternativa: um `boolean feita` (mais simples, mas sem o instante); seria preciso outra coluna depois.
- **Ordem das feitas: a de anotar, não a de marcar (escolha do piloto)** — confirma o protótipo e deixa a lista estável (desmarcar devolve a tarefa ao lugar em que foi anotada); alternativa: ordenar as feitas por `feita_em`, o que faria a última marcada ficar no topo das feitas, mas exigiria outra regra de ordem na tela.
- **Marcar é idempotente: `marcarTarefa(…, feita)` recebe o estado desejado, não um "alternar" (escolha do piloto)** — dois toques rápidos ou duas abas não se desfazem sem querer, e o `UPDATE` continua um único comando; alternativa: `alternarTarefa`, que lê e inverte, e ficaria sujeito a corrida.
- **Marcar de novo uma tarefa já feita mantém o `feita_em` original** (`coalesce`) — o instante é o da primeira marcação.
- **Feita fica visível só até o fim do dia** — vem de `dia` e da regra de hoje; nenhuma regra nova. O que acontece com as pendentes na virada é da #16, e o histórico de feitas está fora de escopo.
- **`marcarTarefa` não filtra por `dia`**, como `corrigirTarefa` (#12) e `removerTarefa` (#13), para não recusar uma marcação feita perto da virada do dia.
- **A tela reordena igual ao domínio** — a regra (pendentes, depois feitas, cada grupo por `criadaEm`) existe nos dois lados, porque a tela precisa dela na hora (otimista); o teste de aceite cobre os dois.
- **Duas abas** — vale a última gravação; aceitável para uma lista pessoal de um aparelho.
- **Novo padrão em `docs/arquitetura.md`** — "Alternar um estado do registro" (a escrita recebe o estado desejado e é um único `UPDATE … RETURNING`).
- **Seletor `?estado=`, mock e `localStorage` removidos** — como nas #9 a #13.
- **Sem dependência de outras stories** — usa só `tarefas` e `aparelhos` da #8; o `Checkbox` já está no projeto.
