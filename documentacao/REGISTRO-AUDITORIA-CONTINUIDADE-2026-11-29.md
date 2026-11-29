# Registro de auditoria e continuidade — 29/11/2026

Projeto Turquia-Marica / Turquia Lanches. Repositório lnpott/Turquia-Marica. Supabase ref sxpsewnfgpkppqivzvcc.
Base: main @ 2085ae1de52088c3adbbc282f43c6536d8b7a24e. Consultas remotas read-only.

## Estado
- PR #68 (Hotfix Lote B) merged. Commit 2085ae1de52088c3adbbc282f43c6536d8b7a24e. CI Quality run #187 success, registro anterior.
- PR #69 (Lote C API payload) aberta, ready-for-review, head 842929df1af1882050ddaa35908553d28bfd012b. CI ainda nao verificado nesta auditoria.
- PR #66 (Lote A RLS/checkout/seed) draft, aberta, head 864e6d81d9540a4ddb6fe54737756cdf79b06523, mergeable=false/conflitos. Migration nao aplicada.
- Nenhuma migration ou escrita de banco executada nesta sessao. Nenhum pedido de teste criado. Nenhum preco/dado alterado.

## Fotografia do Supabase remoto
Migration history:
- 20261121205545 init_schema
- 20261121211412 delivery_zones_and_triggers
- 20261122220703 create_order_rpc
- 20261122220715 fix_handle_updated_at_search_path
- 20261128055419 create_order_grants

Schema/estado:
- RLS enabled nas sete tabelas public (categories, products, product_option_groups, product_options, delivery_zones, orders, order_items).
- 18 produtos no remoto (confirmado por consulta).
- 1 pedido registrado (dados pessoais/identificadores omitidos).
- Policies SELECT (5): categories qual=true; delivery_zones active=true; groups qual=true; options qual=true; products qual=true. Quatro policies de catalogo nao filtram status, contradizindo o objetivo da migration proposta.
- orders/order_items RLS enabled sem policies (advisor INFO).
- create_order(jsonb) SECURITY DEFINER, search_path=public.
- handle_updated_at SECURITY INVOKER; advisor ainda sinaliza search_path mutavel.
- anon/authenticated possuem grants amplos em todas as sete tabelas, incluindo SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER. Finding de hardening confirmado.
- Esta fotografia vale para a consulta de 29/11, nao prova mudancas posteriores.

## Findings priorizados
### P1 segurança
1. Grants excessivos anon/authenticated em tabelas publicas. PR #66 proposta, ainda nao aplicada.
2. Policies permissivas: predicates true para categories/products/groups/options; devem filtrar estados e dependencias. PR #66 proposta.
3. RPC SQL nao valida min_selection/max_selection, cardinalidade de grupos, duplicidade de option IDs no SQL, nem replay uniforme. A API PR #69 nao substitui validacao SQL.
4. Advisor sinaliza search_path mutavel em handle_updated_at; revisar definicao e migration historica, pois migration com fix search_path ja consta no historico remoto.

### P2 integridade
5. Verificar constraint/index UNIQUE idempotency_key e concorrencia; replay via unique_violation retorna items=[], diferente do replay normal.
6. Validar limites/overflow numerico, notas/troco, array, quantidades e opcionais no SQL.
7. PR #69 adiciona API: ids duplicados, notes<=500, paymentChangeFor<=40. CI ainda pendente/nao confirmado.
8. Divergencia de catalogo: banco remoto tem 18 produtos; contagem de seed de 9 nao representa remoto. Nao reconciliar valores sem aprovacao e consulta read-only; seeds preservam preco administrado.

### P3 performance
9. Advisor aponta FKs sem indices: product_option_groups.product_id e product_options.group_id.
10. Advisor unused index: quatro indices (products category/status e orders customer_phone/status); nao remover sem dados de uso/planejamento.
11. Health advisor sem findings.

## Review da migration PR #66
Arquivo: supabase/migrations/20261129170000_harden_public_privileges.sql.
Intencao: revogar grants publicos, SELECT catalogo/zonas, policies filtradas, retirar acesso direto a orders/order_items, grants de sequencias e EXECUTE, fix search_path e default privileges.
Antes de validar/aplicar:
- Reconciliar migration history, branch e main.
- Revisar policies existentes e OR entre policies permissivas.
- Confirmar EXECUTE service_role, owner, sequences e default privileges. Default privileges da proposta sao para role postgres; mapear outros roles criadores.
- Revalidar handle_updated_at/search_path e advisor.
- Testar em staging grants, policies, catalogo, checkout, RPC e admin.
- Sem aplicar diretamente no remoto nesta etapa.

## Lote C: SQL migration a preparar
- Validar optionIds e rejeitar IDs duplicados no SQL.
- Agrupar por group_id e exigir min_selection/max_selection; regras para grupos obrigatorios/ausentes e limites globais.
- Rejeitar opcional de grupo/produto errado, inativo, excessos e incompatibilidades.
- Replay idempotente deve devolver snapshots consistentes, incluindo selected_options, nos dois caminhos.
- Verificar UNIQUE idempotency_key e tratar concorrencia sem mascarar unique violations de outras causas.
- Limites de notas, troco, arrays, quantidades, overflow e totals.
- Testes SQL/staging positivos e negativos, sem pedidos de teste em producao.

## Sequencia para concluir
1. Atualizar PR #69 contra main, revisar e aguardar CI.
2. Migration SQL de integridade RPC em branch separada, testes.
3. Atualizar PR #66 contra main, resolver conflitos, CI e review.
4. Staging isolado: aplicar migrations, validar grants/policies/advisors, checkout/admin/catalogo/RPC/replay/concurrency.
5. Producao: reconciliar estado, backup/rollback, janela e aceite; sem rollout antes de validar.
6. Auditoria post-deploy read-only de grants, policies, functions, migration history, advisors, checkout e logs.
7. Reconciliar catalogo/precos com administracao, sem seeds sobrescrever preco.

## Limites
Read-only no remoto; sem DDL/DML, sem pedidos teste, sem leitura de dados pessoais do pedido. CI/E2E atuais de PR #69 e #66 nao verificados nesta rodada. Findings devem ser revalidados antes de rollout.
