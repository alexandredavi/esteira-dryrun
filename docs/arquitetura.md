# Arquitetura

Os padrões em vigor no código deste produto. A spec técnica (`/fsf:spec`) lê este arquivo antes de desenhar e o atualiza no mesmo PR quando uma decisão cria ou muda um padrão. O dev implementa seguindo o que está aqui, e o review aponta o que foge dele.

Uma story que faz a mesma coisa de um jeito diferente cria dois padrões. Se o jeito novo for melhor, a spec troca a linha aqui e diz o que muda no código antigo.

> Criado pela spec da #11 (2026-11-29), a partir do código da #8 à #10 e das "Notas de implementação" das specs delas. Desde o dev da #11, as três checagens de máquina citadas abaixo estão instaladas e rodam no CI (`.github/workflows/ci.yml`): a regra de lint `fsf-arch/camadas` (`eslint-rules/fsf-arch.mjs`), a rastreabilidade de regras (`scripts/fsf/traceability.mjs`) e a checagem de migrações aditivas (`scripts/fsf/migracoes.mjs`).

## Camadas (impostas pelo lint: `fsf-arch/camadas`)

| Camada | Pasta | Pode importar | Não pode |
|---|---|---|---|
| Domínio | `src/lib/domain/<dominio>.ts` | `drizzle-orm`, `@/db/schema`, `import type { Db } from "@/db"`, outros módulos do domínio | `next`, `react`, `src/app`, `src/components`, `src/lib/mocks`, `getDb()` (o `db` chega por parâmetro) |
| Banco | `src/db/` | drivers (Neon, PGlite) | — |
| Rotas e actions | `src/app/<rota>/` (`page.tsx`, `actions.ts`, `error.tsx`) | `getDb()`, o domínio, telas | `drizzle-orm` e `@/db/schema` (consulta ao banco é do domínio) |
| Telas | `src/components/<area>/` | DS (`src/components/ui`), `actions.ts` de `src/app`, funções puras do domínio | `@/db`, qualquer outro arquivo de `src/app` |

`eslint-disable` não tem efeito em `src/` (fora de `src/components/ui`): se o lint barra, o código muda.

## Regras da esteira

- **Sem transações**: o Neon via HTTP não tem `db.transaction()`. Operação atômica é um único comando SQL (CTE).
- **Migrações só aditivas**: coluna nova em tabela existente é nullable ou tem `DEFAULT`. O CI barra (`scripts/fsf/migracoes.mjs`).
- **Toda regra de negócio da spec tem teste de unidade**: a função listada em "Regras de negócio" existe no arquivo citado e tem um `describe("<funcao>")` no `.test.ts` ao lado. O CI barra (`npm run trace`).
- **Dinheiro** em centavos (inteiro). **Datas** em UTC no banco, exibidas em `America/Sao_Paulo`.
- **Mensagens** de erro e validação em PT-BR, no tom do DS.

## Padrões desta aplicação

| Padrão | Como é | Exemplo | Desde |
|---|---|---|---|
| Resultado do domínio | Validação devolve `Resultado<T>` = `{ ok: true; valor } \| { ok: false; erro: string }`, com a mensagem pronta para a tela; só erro inesperado (aparelho inválido, banco) lança exceção. O tipo mora no módulo puro, para a tela também poder usá-lo | `src/lib/domain/texto-da-tarefa.ts` (tipo), `src/lib/domain/tarefas.ts` (uso) | #8 (tipo movido na #11) |
| Regra pura usada pela tela | Regra de validação que a tela também precisa fica num módulo de domínio **sem** `drizzle-orm` nem `@/db`, importado pelo domínio e pelo client component. Uma fonte só para a regra e a mensagem | `src/lib/domain/texto-da-tarefa.ts` | #11 |
| Contrato da action | `{ ok: true, <recurso> } \| { ok: false, erro }`. A action converte o `Resultado<T>` do domínio, pega a falha do banco com `try/catch`, registra no log **sem o texto da pessoa** e devolve uma mensagem genérica ("Não deu para … agora. Tente de novo.") | `src/app/(app)/actions.ts` | #8 |
| Atualizar a tela depois de escrever | `refresh()` de `next/cache` no fim da action (não `revalidatePath`) | `src/app/(app)/actions.ts` | #8 |
| Escrita na tela | Client component recebe os dados por prop do server component, mostra na hora com `useOptimistic` e chama a action dentro de `startTransition`. **A chamada da action fica em `try/catch`**: uma rejeição (rede, servidor fora do ar) vira a mesma falha de `{ ok: false }`, nunca sobe para o `error.tsx` | `src/components/hoje/lista-de-hoje.tsx` | #8 (try/catch desde #11) |
| Erro ao escrever | Mensagem abaixo do campo com `role="alert"` e `aria-invalid` no campo; a tela valida com a regra pura antes da atualização otimista; o texto que falhou volta ao campo só se ele estiver vazio | `src/components/hoje/lista-de-hoje.tsx` | #8, #11 |
| Erro ao abrir uma rota | `error.tsx` client com `Alert variant="destructive"` e "Tentar de novo" chamando `retry()` (Next 16.3+). Rota cujo conteúdo não combina com o `error.tsx` do grupo ganha o seu | `src/app/(app)/error.tsx`, `src/app/(app)/privacidade/error.tsx` | #8, #10 |
| Tipos que a tela recebe | Escritos à mão em `src/lib/types/<dominio>.ts`, com datas em ISO 8601 UTC (string), não o `$inferSelect` do schema | `src/lib/types/tarefa.ts` | #8 |
| Identidade sem conta | Aparelho anônimo: UUID no cookie `pauta_aparelho` (`httpOnly`, 400 dias), validado por `ehIdDeAparelho`; o aparelho só nasce no primeiro anotar | `src/app/(app)/actions.ts`, `src/lib/domain/tarefas.ts` | #8 |
| "Hoje" | Calculado no servidor em `America/Sao_Paulo` por `diaDeHoje(agora)`; a data do cabeçalho usa a mesma fonte | `src/lib/domain/dia.ts` | #8 |
| Leitura em rota | Server component assíncrono dentro de `<Suspense>` lê `cookies()` e chama uma função de domínio com `await getDb()` | `src/app/(app)/page.tsx` | #8 |
| Testes de unidade do domínio | PGlite em memória por teste (`criarDbDeTeste()` de `src/db/testing.ts`), `db` por parâmetro e `agora` fixo | `src/lib/domain/tarefas.test.ts` | #8 |
| Escrita sobre um registro existente | Um único `UPDATE … WHERE id = … AND aparelho_id = … RETURNING`: a posse é checada na própria escrita, sem leitura antes e sem transação. Nenhuma linha afetada vira `{ ok: false, erro }` ("Não encontramos …"), não exceção | `src/lib/domain/tarefas.ts` (`corrigirTarefa`) | #12 |
| Edição na linha da lista | A linha alterna entre ver e editar (`item-da-tarefa.tsx`); a tela mostra a mudança na hora com `useOptimistic` por id, e na falha (`{ ok: false }` ou rejeição) desfaz, reabre a edição com o que a pessoa tentou e mostra a mensagem na linha (`role="alert"`). Esc e Cancelar não chamam o servidor | `src/components/hoje/item-da-tarefa.tsx` | #12 |
| Exclusão de um registro | Um único `DELETE … WHERE id = … AND aparelho_id = … RETURNING id`: a posse é checada na própria escrita, sem leitura antes e sem transação. Nenhuma linha afetada vira `{ ok: false, erro }` ("Não encontramos …"), não exceção | `src/lib/domain/tarefas.ts` (`removerTarefa`) | #13 |
| Desfazer com prazo na tela | Remover esconde o registro na tela (conjunto de ids escondidos, por cima da lista do servidor) e mostra um aviso (Sonner) com Desfazer por 5 s. Desfazer não chama o servidor; a action só roda quando o prazo acaba ou o aviso é dispensado. Falha (`{ ok: false }` ou rejeição, em `try/catch`) devolve o registro ao mesmo lugar com mensagem na linha (`role="alert"`) | `src/components/hoje/lista-de-hoje.tsx` | #13 |
| Alternar um estado do registro | A escrita recebe o **estado desejado** (`feita: boolean`), não um "alternar": é idempotente e fica num único `UPDATE … WHERE id AND aparelho_id RETURNING`, sem ler antes. Estado guardado como `timestamptz` nullable (nulo = desligado), a tela usa `useOptimistic` por id e, na falha, devolve o registro ao estado de antes com mensagem na linha (`role="alert"`) | `src/lib/domain/tarefas.ts` (`marcarTarefa`) | #14 |
| Derivar um número da lista na tela | Contagem que a tela mostra (ex.: "X de Y feitas") é uma função pura de domínio sobre a lista que está na tela, já com as mudanças otimistas, para mudar na hora e ter teste de unidade. Não vira consulta nem action | `src/lib/domain/progresso.ts` (`contarProgresso`) | #15 |
| Virada do dia | Pendência não é copiada: um único `UPDATE tarefas SET dia = hoje WHERE aparelho_id = … AND dia < hoje AND feita_em IS NULL`, idempotente e sem transação, chamado no começo de `listarTarefasDeHoje`. `criada_em` não muda (mantém a ordem) e as feitas de dias anteriores ficam no banco, fora da lista | `src/lib/domain/tarefas.ts` (`passarPendenciasParaHoje`) | #16 |
| Seletor de preview do protótipo | `?estado=` e `src/lib/mocks/` existem só no protótipo; o dev remove os dois e a página para de ler `searchParams` | `src/app/(app)/page.tsx` | #9 |
| Alvo de toque do campo de anotar | Campo e botão "Anotar" com `h-11 px-4` (44px). Diverge de "botões no tamanho padrão" do README do DS: sugestão de revisão do DS pendente | `src/components/hoje/lista-de-hoje.tsx` | #8 |
