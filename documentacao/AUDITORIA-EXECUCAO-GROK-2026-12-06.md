# Execução da auditoria e remediação GROK — 06/12/2026

**Projeto:** Turquia Lanches  
**Repositório:** `lnpott/Turquia-Marica`  
**Branch:** `fix/grok-audit-remediation-2026-12-06`  
**Base:** `main` em `137ac6a5a5ccbfe2dcbb393f1f7b1c70dea89786`  
**Supabase:** `turquia-lanches` / `sxpsewnfgpkppqivzvcc`  
**Vercel:** `turquia-marica` / `prj_7POeJLsuXiscd9oFqOGwLsQnjogZ`  
**Restrição financeira:** R$ 0 / US$ 0 de custo incremental.

## 1. Baseline revalidado

- Supabase `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Seis migrations registradas no remoto, incluindo GROK-03.
- Branch Supabase `main`: `MIGRATIONS_FAILED`; projeto principal permanece saudável.
- GitHub `main`: commit `137ac6a5`.
- Vercel Production: `READY`, mesmo commit do GitHub.
- Nenhuma PR aberta foi retornada pela consulta de PRs abertas no momento da auditoria.

## 2. Achados confirmados

### Segurança

- `anon` e `authenticated` têm privilégios efetivos SELECT/INSERT/UPDATE/DELETE/TRUNCATE em oito tabelas de negócio, exceto `order_item_options`, que já estava restrita.
- A sequence `orders_order_number_seq` permite USAGE/SELECT/UPDATE aos papéis públicos.
- RLS não limita TRUNCATE.
- Policies de leitura de categories, products, product_option_groups e product_options usam `true`, não limitando a registros publicados.
- `create_order(jsonb)` é SECURITY DEFINER e usa `search_path=public`.
- `handle_updated_at()` não fixa search_path.
- `orders`, `order_items` e `order_item_options` estão com RLS ativo sem policies, compatível com o acesso exclusivo por service role.

### Performance

- FK `product_option_groups.product_id` sem índice de cobertura.
- Não remover índices apenas por estarem marcados como não utilizados.

### Aplicação GROK-03

- A RPC devolve snapshots em snake_case; a API não os preservava.
- Quatro erros de validação novos não eram mapeados para HTTP 400.
- Admin, confirmação e WhatsApp não exibiam os snapshots.
- Checkout já apresenta `data.message` devolvida pela API, sem necessidade de nova alteração visual.

## 3. Escopo em execução

1. Normalização de snapshots e erros de negócio em `api/orders.js`.
2. Nested select de `order_item_options` em `api/admin.js`.
3. Exibição dos snapshots em confirmação, admin e WhatsApp.
4. Testes unitários de erros, normalização, pedidos legados e mensagem WhatsApp.
5. Migration de hardening com privilégios mínimos, policies publicadas, search_path fixo, índice de FK e default privileges.
6. Verificador SQL somente leitura.
7. Preview, CI, aplicação controlada da migration, verificação pós-migration.
8. Atualização da documentação, commit, PR, revisão do diff, merge autorizado e confirmação do deploy.

## 4. Guardrails

- Não criar pedidos reais ou seeds.
- Não alterar preços, zonas, produtos ou pedidos históricos.
- Não cadastrar opcionais fictícios.
- Não expor chaves ou tokens.
- Não criar projeto/branch Supabase pago nem serviço adicional.
- Não executar reset, repair ou db push para contornar drift.
- O merge só ocorre após CI e preview aprovados e verificação pós-migration.

## 5. Evidências e status

- Implementação em branch: em andamento.
- Testes: aguardando CI.
- Migration de segurança: preparada, ainda não aplicada.
- PR: ainda não criada.
- Merge/deploy: pendentes.
