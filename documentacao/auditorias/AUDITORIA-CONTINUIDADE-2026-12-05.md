# Auditoria de continuidade — Turquia-Maricá — 05/12/2026

## Escopo e método

Revisão read-only do estado remoto em 05/12/2026 (BRT), cobrindo GitHub (branches, commits, PRs), Supabase (estado, migrations, grants efetivos, RLS/policies, funções e advisors) e Vercel (projeto e deployments recentes).

Nenhum DDL, DML, GRANT, REVOKE, migration, seed, alteração de preço/pedido, variável de ambiente ou configuração de produção foi executado nesta auditoria.

## 1. GitHub

- Repositório: `lnpott/Turquia-Marica`.
- Branch de referência: `main`.
- HEAD observado: `1d1d020756c09e4f1c2175b7d8046eeb2df17c32` — merge da PR #80.
- Branches encontradas incluem linhas de auditoria, documentação, etapas funcionais e correções. A existência de uma branch não significa que seu conteúdo esteja integrado.
- PR aberta encontrada na consulta: **#79 — docs(ops): Fase B REST + script SQL read-only de grants**. Deve ser revisada como documentação/evidência; não presumir que executa ou corrige grants.
- PRs #76, #77, #78 e #80 aparecem integradas em `main`.

### Marcos recentes

- `58ccada`: registro da auditoria técnica de 04/12.
- `b2408b6`: reconciliação pós-merge da PR #73.
- `d177606` (PR #76): preservação de `products.price_cents` no seed, bloqueio de checkout quando catálogo remoto não está confirmado (`remoteConfirmed`), endpoint `/api/health` em JSON e alinhamento do script `apply_remote_full`. A migration de hardening incluída no trabalho foi explicitamente marcada como não aplicável em produção sem staging.
- `69f2ea7` (PR #77): registro operacional e plano pós-PR #76.
- `ea993e3` (PR #78): smoke da Fase A em 05/12 e bloqueio da Fase B Supabase.
- `1d1d020` (PR #80): revalidação read-only do plano GROK com evidências do Supabase e gate de pré-voo read-only.

### Interpretação

O avanço funcional da PR #76 está integrado ao código de `main`, mas isso não comprova por si só que a migration de hardening esteja aplicada no banco. O próprio registro e o histórico remoto confirmam que ela não foi aplicada.

## 2. Supabase

- Projeto: `turquia-lanches`.
- Ref: `sxpsewnfgpkppqivzvcc`.
- Região: `sa-east-1`.
- PostgreSQL: 17.12.
- Estado: `ACTIVE_HEALTHY`.

### Histórico remoto de migrations

Foram retornadas cinco migrations:

1. `20261121205545 init_schema`
2. `20261121211412 delivery_zones_and_triggers`
3. `20261122220703 create_order_rpc`
4. `20261122220715 fix_handle_updated_at_search_path`
5. `20261128055419 create_order_grants`

A migration chamada `fix_handle_updated_at_search_path` consta no histórico, mas a inspeção da função remota ainda encontrou `proconfig = NULL`. Portanto, o nome da migration não comprova que a função esteja corrigida no estado atual.

### Achado crítico: privilégios efetivos excessivos

Consulta direta a `has_table_privilege` confirmou, nas sete tabelas públicas abaixo, que `anon` e `authenticated` possuem SELECT, INSERT, UPDATE, DELETE e TRUNCATE:

- `categories`
- `products`
- `product_option_groups`
- `product_options`
- `delivery_zones`
- `orders`
- `order_items`

RLS está habilitado nas sete tabelas, mas **não neutraliza TRUNCATE**. A presença de TRUNCATE para papéis públicos continua sendo um bloqueador crítico de segurança. Os privilégios de `service_role` também foram retornados, o que é esperado para o papel operacional privilegiado e não reduz o risco dos papéis públicos.

### Policies RLS observadas

A consulta a `pg_policies` retornou policies somente para SELECT em cinco tabelas:

- `categories`: policy permissiva para `public`, expressão `true`.
- `products`: policy permissiva para `public`, expressão `true`.
- `product_option_groups`: policy permissiva para `public`, expressão `true`.
- `product_options`: policy permissiva para `public`, expressão `true`.
- `delivery_zones`: policy permissiva para `public`, expressão `active = true`.

Não foram encontradas policies em `orders` e `order_items`. Também é necessário revisar se as policies de catálogo realmente aplicam os estados publicados/ativos: os nomes de algumas policies sugerem isso, mas as expressões `true` não filtram estado.

### Funções

Inspeção de `pg_proc` confirmou:

- `public.handle_updated_at()`: owner `postgres`, SECURITY INVOKER, `proconfig = NULL`, EXECUTE disponível para `anon` e `authenticated`. O finding de search_path mutável continua presente.
- `public.create_order`: owner `postgres`, SECURITY DEFINER, `search_path=public`, EXECUTE negado a `anon` e `authenticated`. A função deve continuar restrita ao fluxo server-side previsto; revisar o search_path fixo e a lista de EXECUTE autorizados como parte do hardening.

### Findings do Supabase Advisors

Checks de segurança, performance e health foram retornados como completos. Findings atuais:

- Warning: `function_search_path_mutable` em `public.handle_updated_at`.
- Informação: RLS habilitado sem policy em `orders` e `order_items`.
- Performance: duas FKs sem índice de cobertura em `product_option_groups.product_id` e `product_options.group_id`.
- Performance: seis índices classificados como não utilizados. Não remover sem análise de carga e justificativa.

### Gate do banco

**Não aplicar em produção** a migration proposta `20261205120000_harden_public_privileges.sql` nesta etapa. Antes disso, concluir inventário de policies, grants, default ACLs, sequences, funções, owners e roles criadores; revisar a migration contra o estado real; testar em staging; produzir matriz antes/depois e rollback; obter autorização operacional explícita.

A Fase B permanece bloqueada até a reconciliação integral. O script SQL read-only e a evidência REST da PR #79 são instrumentos de diagnóstico, não correções.

## 3. Vercel

- Projeto: `turquia-marica`.
- Framework: Vite.
- Node: 24.x.
- Domínio principal: https://turquia-marica.vercel.app
- Último deployment de produção observado: `READY`.
- Commit de produção: `1d1d020756c09e4f1c2175b7d8046eeb2df17c32`, branch `main`, merge da PR #80.
- Deployments de produção anteriores também aparecem como READY nos commits `ea993e3`, `69f2ea7` e `d177606`.

O estado READY comprova conclusão do deployment, não validação funcional de checkout, persistência de pedidos, autorização administrativa ou segurança do banco. Essas validações precisam de evidências próprias.

## 4. Estado consolidado

| Área | Estado observado | Interpretação |
|---|---|---|
| GitHub main | Atualizado até PR #80 | Documentação e código recentes integrados |
| PR aberta | #79 | Evidência read-only ainda em revisão |
| Supabase | ACTIVE_HEALTHY | Serviço ativo, mas com exposição crítica |
| Grants públicos | Crítico | TRUNCATE e escrita concedidos a anon/authenticated |
| Policies catálogo | Incompleto | Algumas policies usam `true`, sem filtro de estado |
| Orders/order_items | Sem policies | RLS sem política; grants excessivos continuam existindo |
| handle_updated_at | Warning | search_path não fixado na função remota |
| Vercel produção | READY | Deploy no HEAD de main; não equivale a QA funcional |
| Migration de hardening | Não aplicada | Não considerar corrigido |

## 5. Próxima sequência recomendada

1. Revisar e concluir a PR #79 sem confundir evidência com alteração de produção.
2. Completar GROK-01: inventário read-only integral de policies, grants, default ACLs, sequences, funções, owners e migrations locais/remotas.
3. Corrigir a proposta de hardening com base no inventário, incluindo remoção dos privilégios públicos indevidos e policies de catálogo com filtros reais.
4. Testar a migration em staging, incluindo tentativas negativas de TRUNCATE e escrita por `anon`/`authenticated`, leitura de catálogo por estado e fluxo legítimo de pedido.
5. Somente após revisão, staging, rollback e autorização explícita, planejar aplicação em produção.
6. Reexecutar advisors e consultas de verificação após a correção.
7. Validar separadamente no Vercel os fluxos reais de catálogo, preço, checkout, criação de pedido, painel administrativo e health.

## 6. Restrições preservadas

- Não alterar `ADMIN_TOKEN` nem expor segredos.
- Não inventar preços ou substituir preços oficiais.
- `products.price_cents` permanece como fonte única de preço; o seed não pode sobrescrever preços administrados.
- Não alterar pedidos antigos.
- Não aplicar migrations, grants ou alterações de banco em produção sem staging, revisão e autorização específica.
- Não tratar deployment READY, migration presente no repositório ou teste documental como prova de correção em produção.

---
Registro produzido em 05/12/2026 com consultas read-only aos serviços conectados.
