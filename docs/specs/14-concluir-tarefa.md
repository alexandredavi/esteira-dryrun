---
issue: 14
epic: 6
slug: concluir-tarefa
status: design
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

<!-- Preenchido por /esteira:spec: modelo de dados, contratos, regras, plano de testes, troca dos mocks, decisões. -->

_Pendente._
