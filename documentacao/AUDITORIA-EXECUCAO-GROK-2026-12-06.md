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
- Sete migrations registradas no remoto, incluindo GROK-03 e o hardening aplicado em 06/12.
- Branch Supabase `main`: `MIGRATIONS_FAILED`; projeto principal permanece saudável.
- GitHub `main`: commit `137ac6a5`.
- Vercel Production: `READY`, mesmo commit do GitHub.
- PR #88 criada para implementação e hardening; base main sem divergência no momento da abertura.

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

## 3. Escopo executado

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



## 5. Migration aplicada e verificação pós-aplicação

- Migration remota: versão 20261206192526, nome grok_audit_hardening_20261206160000.
- Arquivo versionado: supabase/migrations/20261206192526_grok_audit_hardening_20261206160000.sql.
- Ensaio transacional com ROLLBACK executado antes da aplicação.
- anon e authenticated: sem INSERT/UPDATE/DELETE/TRUNCATE nas oito tabelas; sem SELECT direto em orders, order_items e order_item_options.
- SELECT público permitido somente nas cinco tabelas de catálogo/zonas.
- Sequence orders_order_number_seq: USAGE/SELECT/UPDATE negados a anon e authenticated.
- create_order(jsonb): search_path vazio; EXECUTE negado a anon/authenticated e permitido a service_role.
- handle_updated_at(): search_path=pg_catalog; EXECUTE negado a anon/authenticated.
- Policies de catálogo: categories/products/groups/options condicionadas a status ativo; delivery_zones exige active=true.
- FK product_option_groups.product_id: índice idx_product_option_groups_product_id criado.
- Contagens preservadas: 5 categories, 18 products, 3 delivery zones, 1 order, 1 order_item, 0 groups, 0 options, 0 order_item_options.
- Advisors: sem finding de search_path mutável e sem FK não indexada. Permanecem findings INFO esperados para RLS sem policy em tabelas de pedidos e índices ainda não usados.

## 6. Limitações e pendências

- Default ACL de postgres corrigido. O executor conectado como postgres não é superuser e não tem membership em supabase_admin; os default privileges desse proprietário permanecem amplos e exigem sessão administrativa autorizada.
- Branch Supabase main continua com status MIGRATIONS_FAILED; o projeto de produção permanece ACTIVE_HEALTHY. Não foi executado reset/repair/rebase para mascarar o drift.
- PR #88 merged por squash em `fe6611dbc5613cd54637d7eac7ba8c8e6a563e0e`.
- Vercel Production deployment `dpl_9Ji1nmdUMCfCxefsZvc13XRvkhQV` ficou `READY` para o mesmo commit.
- Smoke test em produção: `/api/health` HTTP 200; `/api/admin` sem token HTTP 401 esperado.
- Runtime logs production: nenhum log `error`/`fatal` nos 30 minutos consultados.
- CI final #253: `npm ci`, `npm run check` e `npm run test:e2e` concluídos com sucesso.

## 7. Evidências de aplicação

- CI run #248: npm ci, npm run check e npm run test:e2e concluídos com sucesso.
- Vercel Preview da branch: READY; /api/health respondeu HTTP 200; /api/admin sem token respondeu HTTP 401 esperado.
- PR: [#88](https://github.com/lnpott/Turquia-Marica/pull/88).
- Nenhum pedido real, seed, alteração de preço/zona ou dado histórico foi criado/modificado.


## 8. Encerramento

PR #88 integrada em main; aplicação publicada e verificada em produção. Pendências remanescentes não bloqueantes para esta entrega: default ACL de supabase_admin (exige sessão administrativa com membership/superuser) e status MIGRATIONS_FAILED da branch de desenvolvimento Supabase, sem impacto no projeto principal ACTIVE_HEALTHY. Nenhum recurso pago, pedido real ou alteração de dados comerciais foi criado.


## 9. Revisão da PR #89 e correção complementar — 06/12/2026

### Resultado da auditoria da PR #89
- PR #89 foi aberta contra `main` reutilizando `fix/grok-audit-remediation-2026-12-06`, branch já usada pela PR #88.
- A comparação reportou histórico divergente: 24 commits à frente, 6 atrás, merge base `137ac6a5`; GitHub marcou a PR como `mergeable=false`.
- Os arquivos de runtime da PR #89 já estão presentes em `main` após o merge da #88. A PR não representa uma nova entrega independente e não deve ser mesclada novamente.
- A revisão Codex encontrou um bug P2 real em `api/orders.js`: na criação inicial, a RPC `create_order` devolve cada `option_snapshot` com `unit_price_cents`, mas sem `total_price_cents`. O normalizador devolvia `null`, embora a função persista o total corretamente em `order_item_options`. No replay, o total já é lido da tabela.

### Correção complementar
- Nova branch baseada na `main`: `fix/grok-option-snapshot-totals-2026-12-06`.
- `api/orders.js`: quando a RPC não fornece o total, a API calcula `unitPriceCents × quantity` em centavos, somente com inteiros seguros. Se a RPC fornecer total explícito, ele tem precedência.
- `tests/grok-03-order-snapshots.test.js`: adicionado caso cobrindo snapshot novo sem `total_price_cents`, com quantidade maior que 1.
- Nenhuma migration ou escrita no Supabase foi necessária: a inspeção da função e das colunas confirmou que o total já é persistido na tabela de snapshots.
- Nenhum pedido foi criado para testar; nenhum preço, produto, zona ou pedido histórico foi alterado.

### Validação e estado
- CI #260 (PR) e #261 (push pós-merge): sucesso em `npm ci`, `npm run check` e `npm run test:e2e`.
- Preview Vercel READY; `/api/health` HTTP 200 e `/api/admin` sem token HTTP 401 esperado.
- PR #90 merged por squash em `8c08795d45f9f2c0b651de4ed146b8d63d35708a`.
- PR #89 fechada como duplicada/superseded; nenhuma alteração foi reaplicada.


## 10. Fechamento da revisão PR #89 — 06/12/2026

- PR #90 integrada por squash em `8c08795d45f9f2c0b651de4ed146b8d63d35708a`.
- CI Quality #260 (pré-merge) e #261 (pós-merge) concluídos com sucesso; ambos executaram `npm ci`, `npm run check`, instalação do Chromium e `npm run test:e2e`.
- Codex review da PR #90 concluiu sem findings e sem threads pendentes.
- Preview Vercel da correção: READY; `/api/health` 200 e `/api/admin` sem token 401.
- Production deployment `dpl_8NuNxCjWRoaUZJePhyWuxzNa2zrH` READY para o commit `8c08795`; smoke tests de produção: `/api/health` 200 e `/api/admin` sem token 401.
- PR #89 fechada como duplicada/superseded, pois a branch já havia sido integrada pela #88. Seu único achado novo foi corrigido pela #90.
- Nenhuma migration ou escrita no Supabase; nenhuma criação de pedido, seed ou alteração comercial/histórica.


## 11. Revalidação pós-hardening e estado real dos privilégios — 06/12/2026 (BRT)

Esta seção corrige e atualiza a leitura operacional das constatações históricas das seções 2 e 6. A seção 5 descreve o resultado pretendido da migration; os itens abaixo foram reconsultados diretamente no PostgreSQL.

### Estado efetivo confirmado

- Projeto `sxpsewnfgpkppqivzvcc`: `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Histórico remoto contém sete migrations, incluindo `20261206192526_grok_audit_hardening_20261206160000`.
- `anon` e `authenticated` não têm privilégios efetivos de INSERT, UPDATE, DELETE ou TRUNCATE nas tabelas públicas de negócio.
- `anon` e `authenticated` só têm SELECT nas cinco tabelas de catálogo/zonas. Não têm SELECT direto em `orders`, `order_items` ou `order_item_options`.
- A verificação específica de `has_table_privilege` confirmou `anon_orders_truncate=false`, `anon_products_truncate=false` e `anon_products_select=true`.
- As cinco policies foram inspecionadas em `pg_policies`: categories e products exigem status active; grupos de opcionais exigem produto e categoria ativos; opções exigem status active e cadeia de produto/categoria ativos; zonas exigem `active=true`.
- `orders`, `order_items` e `order_item_options` permanecem com RLS habilitado e sem policies. Isso é intencional no modelo atual, pois não há acesso direto pelo cliente; pedidos passam pela API server-side e RPC controlada. Os avisos INFO `rls_enabled_no_policy` são esperados e não devem ser resolvidos com policies abertas.
- `create_order(jsonb)` é `SECURITY DEFINER`, `search_path=''`, objetos de negócio qualificados com `public`, EXECUTE apenas para `service_role`; `anon` e `authenticated` não executam.
- `handle_updated_at()` usa `search_path=pg_catalog`; EXECUTE não está disponível a `anon`/`authenticated`.
- Sequence `orders_order_number_seq` não concede privilégios a `anon`/`authenticated`.
- Índice `idx_product_option_groups_product_id` existe e cobre a FK apontada na auditoria.
- Default ACLs de `postgres` em `public` estão restritas a `postgres` e `service_role`.

### Pendência administrativa isolada

O catálogo `pg_default_acl` ainda mostra default privileges amplos para objetos futuros criados pelo proprietário `supabase_admin` no schema `public` (anon/authenticated com privilégios de tabelas, sequences e EXECUTE em funções). A sessão atual é `postgres`, não é superuser e `pg_has_role(current_user, 'supabase_admin', 'MEMBER')` retorna false. Portanto, a migration não deve tentar alterar os default privileges de `supabase_admin` a partir desta sessão. É necessária sessão administrativa autorizada/membership apropriado. Não houve tentativa de escalada ou contorno.

### Advisors e branch

- Security advisor: três INFO `rls_enabled_no_policy` nas tabelas de pedidos, coerentes com o acesso exclusivo por backend.
- Performance advisor: quatro INFO `unused_index`; não remover índices em banco com pouco tráfego apenas por esse alerta.
- A branch de desenvolvimento Supabase continua `MIGRATIONS_FAILED` (o preview do branch reportou `ACTIVE_HEALTHY`); produção segue `ACTIVE_HEALTHY`. Não executar reset, repair ou merge sem diagnóstico específico do drift.
- Nenhuma migration nova foi necessária nesta revalidação: a migration de hardening já está aplicada e os controles efetivos foram confirmados. Nenhum pedido, seed, preço, produto, zona ou dado histórico foi alterado.


## 12. Auditoria de Data API e ajuste manual necessário — 06/12/2026

### Evidência do Dashboard fornecida pelo proprietário
- Exposed schemas: 2/2.
- Exposed tables: 0/8.
- Exposed functions: 0/2.
- Automatically expose new tables: OFF.
- Extra search path: public, extensions; Max rows: 1000.

### Diagnóstico funcional
O código versionado em `api/orders.js` usa `createClient(supabaseUrl, SUPABASE_SERVICE_ROLE_KEY)` e chama `rpc('create_order', { payload })`. Essa chamada usa a Data API. Com zero funções expostas, a RPC não é alcançável mesmo com EXECUTE concedido a service_role. O catálogo da vitrine também depende de endpoints REST das tabelas.

### Ajuste exato a ser feito pelo proprietário
Dashboard → Database → Configuration → Data API:
1. Habilitar exposição individual de `categories`, `products`, `product_option_groups`, `product_options`, `delivery_zones`.
2. Habilitar exposição individual de `create_order(jsonb)`.
3. Manter `orders`, `order_items`, `order_item_options` e `handle_updated_at()` não expostas.
4. Manter Automatically expose new tables OFF.
5. Salvar e solicitar/realizar smoke tests de catálogo e checkout.

Os GRANTs existentes foram verificados: anon/authenticated possuem SELECT somente nas cinco tabelas públicas de catálogo/zonas; não possuem acesso às tabelas de pedidos nem EXECUTE em create_order. service_role possui EXECUTE na RPC. A exposição individual só habilita a rota da Data API e não substitui os GRANTs/RLS.

### ACL interna de supabase_admin
A consulta read-only confirmou ACL padrão ampla do proprietário interno `supabase_admin`, mas a sessão atual é `postgres` e não possui membership. Não há operação de conector para alternar essa role nem para gerenciar as configurações Data API. Não tentar SET ROLE, GRANT a si mesmo ou alterar roles internas. A documentação oficial de segurança orienta opt-in da exposição e default privileges para objetos criados por `postgres`; a configuração `Automatically expose new tables` já está OFF. Não há ação adicional segura a executar sobre a ACL interna de supabase_admin pelo conector.

### Outros resultados atuais
- Projeto principal ACTIVE_HEALTHY, PostgreSQL 17.12, sete migrations.
- RLS habilitado nas oito tabelas.
- Cinco policies de leitura ativa verificadas.
- create_order SECURITY DEFINER com search_path vazio e EXECUTE restrito a service_role.
- handle_updated_at SECURITY INVOKER com search_path pg_catalog.
- Default privileges de postgres em public restritos.
- Três INFO rls_enabled_no_policy nas tabelas de pedidos são esperados pelo desenho backend-only.
- Quatro INFO unused_index não justificam remoção sem dados de workload.
- Branch Supabase: MIGRATIONS_FAILED, preview ACTIVE_HEALTHY; sem reset/repair/rebase até diagnosticar a causa com logs/metadata específicos.

Nenhum dado comercial ou pedido foi modificado. Nenhuma migration nova foi aplicada nesta auditoria.
