# TURQUIA_AI_CONTEXT.md — Contexto canônico para agentes de IA

> **Leitura obrigatória antes de qualquer trabalho neste repositório.**
> Última consolidação operacional: 06/12/2026 (BRT).
>
> **ATENÇÃO:** este arquivo foi esvaziado acidentalmente em commits e7cce207/8fe1af76 e restaurado com checkpoint + ponteiros. O texto integral histórico das seções 1–12 está no commit `af21c3878e9f4db50de36a7b92b075cfaa6ec664`. Use o histórico Git se precisar do corpo completo anterior.

## Objetivo do produto

Turquia Lanches — site/catálogo/pedidos da loja em Parque Nanci, Maricá/RJ. Supabase é fonte oficial de catálogo, preço, zonas e pedidos. Navegador nunca é autoridade financeira. WhatsApp é canal de comunicação, não prova de aceite/pagamento.

Produção: https://turquia-marica.vercel.app/

## Estado GROK (06/12/2026)

| Lote | Estado |
|---|---|
| GROK-00 / GROK-01 | Concluídos no escopo documentado |
| GROK-02 | **Hardening aplicado** — privilégios públicos revogados, policies filtradas, search_path fixo; default ACL de supabase_admin ainda requer acesso administrativo |
| GROK-03 banco | Migration `20261205203942` aplicada e versionada em `main` (PR #85/#87) |
| GROK-03 app | **Integrado e publicado** — PR #88 merged; correção complementar de total de opcionais em PR #90; PR #89 é duplicada e não deve ser mesclada |
| GROK-04+ | Não iniciados |

- Supabase `turquia-lanches` (`sxpsewnfgpkppqivzvcc`): `ACTIVE_HEALTHY`, sa-east-1.
- Notebook auditoria: https://supabase.com/dashboard/project/sxpsewnfgpkppqivzvcc/explorer/notebook/01def04a-0eae-4495-8775-803de1cf979c
- Baseline dados: 5 categorias, 18 produtos (preço teste R$ 14,12), 0 grupos/opções, 3 zonas, 1 pedido histórico.
- **Não** publicar R$ 14,12 como comercial. **Não** inventar opcionais. **Não** alterar pedido/preço histórico.

## Plano de integração e hardening GROK — 06/12/2026

**Documento canônico:** [`documentacao/PLANO_GROK_03_APP_INTEGRACAO.md`](documentacao/PLANO_GROK_03_APP_INTEGRACAO.md)

Escopo da próxima entrega de código:
1. `api/orders.js` — erros novos (`OPTION_SELECTION_LIMIT`, `DUPLICATE_OPTIONS`, `INVALID_ORDER_ITEM`, `INVALID_ORDER_PAYLOAD`) como 400; preservar `optionSnapshots`.
2. `api/admin.js` — nested select de `order_item_options`.
3. `OrderConfirmedPage.jsx` + `whatsappOrder.js` — exibir adicionais do snapshot.
4. Checkout — mensagens de erro legíveis.
5. Testes unitários mínimos.

Branch executada: `fix/grok-audit-remediation-2026-12-06` (PR #88).

Ordem: API orders → WhatsApp/confirmação → admin → checkout msgs → testes → PR.

Fora de escopo: seed, preço comercial, pedido real em produção, custo extra. Migration de hardening aplicada: `20261206192526_grok_audit_hardening_20261206160000`.

## Documentos de referência imediata

| Documento | Papel |
|---|---|
| `documentacao/PLANO_GROK_03_APP_INTEGRACAO.md` | Plano operacional da integração app |
| `documentacao/CONSOLIDACAO_PRS_GROK_2026-12-05.md` | Auditoria PRs #84/#85 |
| `documentacao/PLANO_GROK_IMPLEMENTACAO.md` | Plano geral + seção 14 |
| `AGENTS.md` | Regras globais de agentes |
| `GUIA.md` / `ROADMAP.md` | Arquitetura e escopo |

## Regras inegociáveis (resumo)

- Sem TRUNCATE/DROP/seed/db push; hardening é versionado e aplicado por migration controlada.
- Sem alterar preço comercial ou pedido histórico.
- Sem expor service role / ADMIN_TOKEN.
- Sem inventar dados comerciais.
- Evidência atual prevalece sobre documento antigo.

**Execução atual:** `documentacao/AUDITORIA-EXECUCAO-GROK-2026-12-06.md`.

**Regra central: contexto orienta; evidência decide.**


## Complemento operacional — revisão PR #89 (06/12/2026)

- PR #89 reutilizou a branch já integrada pela #88, apresentou histórico divergente e foi fechada como duplicada/superseded.
- Achado P2: snapshots da criação inicial omitem total no JSON retornado pela RPC, embora o total seja persistido no banco.
- Correção isolada na PR #90, merged em `8c08795`: derivar o total em centavos no normalizador quando ausente, preservando total explícito; teste unitário para quantidade > 1.
- A correção não requer DDL nem alteração de dados. Ver `documentacao/AUDITORIA-EXECUCAO-GROK-2026-12-06.md`.

- CI #260 e #261 aprovados; Codex review da PR #90 sem findings; Preview e Production Vercel READY; smoke tests `/api/health` 200 e `/api/admin` sem token 401.


## Revalidação de segurança Supabase — 06/12/2026 (BRT, pós-hardening)

Esta seção prevalece sobre descrições históricas de grants/policies anteriores à migration `20261206192526_grok_audit_hardening_20261206160000`.

- Projeto `sxpsewnfgpkppqivzvcc`: `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Migration de hardening consta no histórico remoto.
- ACLs efetivas nas oito tabelas públicas foram verificadas: `anon`/`authenticated` não têm INSERT, UPDATE, DELETE ou TRUNCATE; não têm acesso direto a `orders`, `order_items` e `order_item_options`.
- Leitura pública permanece restrita às cinco tabelas necessárias à vitrine: categories, products, product_option_groups, product_options e delivery_zones.
- Policies foram verificadas no catálogo PostgreSQL: categories/products/grupos/opções exigem registros ativos e relações com produto/categoria ativos; delivery_zones exige `active=true`.
- Tabelas de pedidos permanecem com RLS habilitado e sem policies, intencionalmente: o acesso é via backend/RPC privilegiada; não criar policy pública genérica.
- `create_order(jsonb)` está `SECURITY DEFINER`, com `search_path=''`, objetos de negócio qualificados pelo schema `public`, e EXECUTE restrito a `service_role`; `anon` e `authenticated` não executam.
- `handle_updated_at()` usa `search_path=pg_catalog`; EXECUTE não está disponível a `anon`/`authenticated`.
- Sequence `orders_order_number_seq` não concede privilégios aos papéis públicos.
- Índice `idx_product_option_groups_product_id` existe.
- Default privileges de `postgres` em `public` estão restritos a `postgres` e `service_role`.
- Pendência administrativa: default ACL de objetos criados por `supabase_admin` no schema `public` ainda inclui anon/authenticated. A sessão conectada como `postgres` não é membro de `supabase_admin`; não tentar contornar ou elevar privilégios. Corrigir somente em sessão administrativa autorizada.
- Advisors atuais: três INFO `rls_enabled_no_policy` nas tabelas de pedidos (esperados pelo modelo de acesso); quatro INFO `unused_index` em banco de baixo tráfego. Não remover índices apenas por esse alerta.
- Branch Supabase de desenvolvimento ainda reporta `MIGRATIONS_FAILED`; o projeto principal permanece saudável. Não executar reset/repair/merge para mascarar drift.

Nenhuma escrita de dados comerciais ou pedidos foi realizada nesta revalidação.


## Auditoria Data API e privilégios padrão — 06/12/2026 (revisão da captura do Dashboard)

### Configuração observada no Dashboard
- Exposed schemas: 2 de 2 (a captura mostra os dois schemas selecionados; confirmar que são os schemas esperados, sem adicionar schemas).
- Exposed tables: 0 de 8.
- Exposed functions: 0 de 2.
- Automatically expose new tables: OFF (já está desativado; manter assim).
- Extra search path: `public`, `extensions`; Max rows: 1000.

### Impacto funcional e configuração mínima recomendada
O backend `api/orders.js` chama `supabaseServer.rpc('create_order', ...)` usando `SUPABASE_SERVICE_ROLE_KEY` e o endpoint da Data API. Portanto, deixar todas as funções não expostas impede a resolução da RPC mesmo com o GRANT SQL correto. A vitrine também depende da Data API para ler o catálogo.

Na tela Database → Configuration → Data API, habilitar individualmente apenas:
- Tabelas: `categories`, `products`, `product_option_groups`, `product_options`, `delivery_zones`.
- Função: `create_order(jsonb)`.

Manter não expostas: `orders`, `order_items`, `order_item_options` e `handle_updated_at()`.
Manter `Automatically expose new tables` OFF. Não habilitar schema adicional. A exposição de endpoint não concede por si só privilégio SQL: os GRANTs existentes continuam sendo a barreira; anon/authenticated têm somente SELECT nas cinco tabelas de catálogo/zonas e não têm EXECUTE em `create_order`; service_role tem EXECUTE na RPC.

**Ação manual pendente do proprietário:** aplicar os toggles acima no Dashboard e salvar. A integração Supabase disponível não expõe uma operação de Management API para alterar esses toggles; não alegar que foram alterados pelo conector.

### Revisão da pendência supabase_admin
A consulta atual de `pg_default_acl` confirma ACLs padrão amplas para objetos criados por `supabase_admin` em `public`, mas a sessão do conector é `postgres`, sem membership em `supabase_admin`. Não é possível nem apropriado tentar assumir essa role. A documentação atual de segurança da Data API recomenda explicitamente configurar default privileges para `postgres` e usar exposição opt-in; não orienta modificar ACLs internas de `supabase_admin` em projetos hospedados. Assim, não tratar essa ACL interna como ação manual pendente nem tentar alterá-la. O controle operacional suportado é manter a exposição automática OFF, RLS e GRANTs mínimos.

### Estado do banco reconsultado
- Produção `ACTIVE_HEALTHY`, PostgreSQL 17.12; sete migrations remotas, incluindo hardening 20261206192526.
- Oito tabelas públicas com RLS habilitado.
- Cinco policies SELECT de catálogo/zonas filtram registros ativos e relações ativas.
- `orders`, `order_items`, `order_item_options`: RLS ON, sem policies, sem privilégios diretos para anon/authenticated; acesso por backend privilegiado.
- `create_order(jsonb)`: SECURITY DEFINER, search_path vazio, EXECUTE para service_role apenas.
- `handle_updated_at()`: SECURITY INVOKER, search_path pg_catalog, sem EXECUTE para anon/authenticated.
- Default ACLs de `postgres` em `public` revogam privilégios automáticos para anon/authenticated/PUBLIC.
- Advisors: 3 INFO RLS sem policy nas tabelas de pedidos (intencional); 4 INFO unused_index (não remover sem evidência de workload).
- Branch Supabase reporta `MIGRATIONS_FAILED` e preview `ACTIVE_HEALTHY`; sem evidência suficiente para reset/repair/rebase. Não executar operações destrutivas.

Nenhuma escrita em dados comerciais, pedidos, produtos, preços ou zonas foi realizada nesta auditoria.


## Correção obrigatória da allowlist Data API — 12/12/2026

A revisão do PR #92 identificou que a allowlist anterior estava incompleta para a aplicação administrativa. O endpoint `api/admin.js` consulta `orders` com relações aninhadas `order_items` e `order_item_options`, além de atualizar `orders`, usando `service_role` pela Data API. Portanto, a configuração mínima funcional deve expor as oito tabelas públicas existentes, não apenas as cinco tabelas de catálogo:

- Catálogo: `categories`, `products`, `product_option_groups`, `product_options`, `delivery_zones`.
- Administração backend-only: `orders`, `order_items`, `order_item_options`.
- Função: `create_order(jsonb)`.
- Manter `handle_updated_at()` não exposta; é função de trigger, não endpoint da aplicação.

A exposição das três tabelas de pedidos é somente habilitação de rota na Data API. Ela NÃO concede acesso a `anon` ou `authenticated`: preservar RLS, ausência de policies públicas e ausência de GRANTs diretos para esses papéis. O backend deve usar exclusivamente `SUPABASE_SERVICE_ROLE_KEY`, nunca enviar essa chave ao navegador. Revalidar os privilégios SQL após qualquer mudança.

### ACL padrão de supabase_admin: risco residual explícito

A ACL padrão interna de `supabase_admin` no schema `public` não pode ser alterada pela sessão `postgres` do conector e não se deve tentar `SET ROLE`, auto-concessão ou contorno de privilégios. A exposição automática de novos objetos permanece OFF, mas isso não elimina por si só o risco de objetos futuros criados por `supabase_admin` herdarem privilégios padrão amplos. Limite operacional: criar objetos da aplicação por migrations controladas sob o proprietário `postgres`; após mudanças administrativas, auditar `pg_default_acl`, `information_schema.role_table_grants`, `information_schema.routine_privileges` e a lista de objetos expostos. Não criar objetos de aplicação manualmente como `supabase_admin`.

### Validação observada em 12/12/2026

- Supabase produção: `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Oito tabelas públicas com RLS habilitado; `create_order(jsonb)` executável apenas por `service_role`.
- Vercel: variáveis `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `ADMIN_TOKEN` constam configuradas para Production (valores não foram lidos nem exibidos).
- O deployment READY mais recente é preview da branch de documentação; o último deployment identificado como Production continua associado ao commit `164f671` de `main`. Não confundir preview READY com publicação em produção.
- A configuração de Exposed tables/functions no Dashboard não é alterável pelos conectores disponíveis nesta sessão. O proprietário ainda precisa aplicar a allowlist acima no Dashboard e executar smoke tests sem criar pedidos reais.

Nenhuma tabela, policy, grant, dado comercial, preço ou pedido foi alterado por esta correção documental.
