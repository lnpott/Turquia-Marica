# Registro operacional — Turquia Lanches

Regra permanente: em cada sessão ops, registrar **o que foi** e **o que não foi** feito.

---

## Sessão 13/12/2026 (BRT) — TURQUIA ALIGNMENT e revalidação cruzada

### O que foi feito
1. Revalidado GitHub: main no commit 81bf65e80b96d43e8f70e0e32d1161db3941d4a9; PR #115 merged.
2. Revalidado Vercel: Production dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy READY no mesmo commit, Node 22.x, região gru1; ambos os gates de checkout em Production lidos como false.
3. Revalidado Supabase: projeto ACTIVE_HEALTHY, PostgreSQL 17.12; 11 migrations remotas correspondem aos 11 arquivos versionados.
4. Consultas SQL somente leitura confirmaram 18 produtos, 5 categorias, 3 zonas, 1 pedido histórico, 1 item de pedido e 0 snapshots de opcionais.
5. Confirmado que todos os produtos estão com price_cents=1412 (R$ 14,12), dado de teste, não comercial.
6. Confirmado que anon/authenticated não têm privilégios diretos nas três tabelas de pedidos; service_role mantém SELECT/UPDATE/DELETE/TRUNCATE e não tem INSERT direto.
7. Confirmado que create_order(jsonb) é SECURITY DEFINER, com search_path vazio e EXECUTE apenas para service_role.
8. Confirmado por pg_default_acl que supabase_admin mantém privilégios padrão amplos para objetos futuros em public. A conexão atual não tem membership dessa role; nenhuma tentativa de elevação foi feita.
9. Confirmado que a branch Supabase main está FUNCTIONS_DEPLOYED e o preview project ACTIVE_HEALTHY.
10. Inspecionados App.jsx, useCatalog, CheckoutPage, AdminPage, api/admin.js, api/orders.js, package.json e documentacao/ADMIN-OPERACIONAL.md.
11. Criado o plano TURQUIA ALIGNMENT com classificação de evidências, gates P0–P4, revisão multi-IA, critérios de aceite e salvaguardas.
12. Reconciliada a prioridade: validação de PATCH administrativo não deve preceder a revisão dos bloqueios P0 nem ocorrer em Production sem autorização específica.
13. Solicitada à Vercel a desativação temporária de Preview deployments para preservar a janela de testes. A resposta de leitura disponível não expõe o campo para confirmação independente; tratar a pausa como parcialmente verificada até conferir no painel/API apropriada.

### O que não foi feito
- Nenhuma escrita, migration ou alteração de dados no Supabase.
- Nenhum preço, produto, zona, pedido ou dado comercial alterado.
- Nenhum secret foi descriptografado, impresso ou alterado.
- Nenhum PATCH administrativo autenticado foi executado.
- Nenhum pedido de teste foi criado.
- Nenhum deploy ou promoção de Production foi iniciado nesta sessão.
- Nenhum upgrade ou recurso pago foi contratado.

### Bloqueios e próximos passos
1. Corrigir default ACL de supabase_admin por caminho administrativo suportado.
2. Revisar e reduzir DELETE/TRUNCATE de service_role nas tabelas de pedidos, com análise de dependências e rollback.
3. Comprovar isolamento do Supabase Preview sem expor credenciais.
4. Confirmar a pausa de Preview deployments antes de abrir a janela de testes.
5. Só então executar P1 do admin em fixture isolada, autorizada e reversível.
6. Completar CRUD administrativo, auditoria, paginação e proteção contra concorrência.
7. Obter aceite comercial e operacional antes de qualquer liberação.


---

## Sessão 12/12/2026 (BRT) — Liberação de testes em Preview + validação de build

### O que foi feito
1. Configuradas `VITE_CHECKOUT_ENABLED=true` e `CHECKOUT_ENABLED=true` no ambiente **Preview** da Vercel (Production permanece `false`).
2. Executado `npm run lint` (0 erros) e `npm run build` (`vite build && npm run audit:demo-leak` — build limpo sem artefatos de demo).
3. Fluxo pronto para teste ponta a ponta em Preview (com preços de teste e WhatsApp `5521990823834`), mantendo Production protegido.

---

## Sessão 12/12/2026 (BRT) — Parametrização WhatsApp + reativação da RPC `create_order`

### O que foi feito
1. Integrada PR #110 (`8a1fa14`): `src/services/whatsappOrder.js` agora lê `VITE_WHATSAPP_PHONE` com fallback oficial `5521964699374`.
2. Configurada variável `VITE_WHATSAPP_PHONE=5521990823834` no ambiente **Preview** da Vercel (para testes sem acionar o número da loja; Production mantém fallback oficial).
3. Criada e aplicada no Supabase remoto (`turquia-lanches`, `sxpsewnfgpkppqivzvcc`) a migration `supabase/migrations/20261212063819_enable_order_creation_rpc.sql`, restaurando `GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO service_role` e mantendo `PUBLIC`/`anon`/`authenticated` revogados.

---

## Sessão 12/12/2026 (BRT) — Auditoria e reestruturação do plano de execução

### O que foi feito
1. Auditado estado real: `main` em `5bc841f` (CI `Quality` #48938828755 `success`), PR #108 aberta e preservada, Production Vercel em `dpl_ECJRaCDAebB6fHJVs5HAjrCEfBfq` (`6a3ebee`), bloqueio de cota `api-deployments-free-per-day`, Supabase `ACTIVE_HEALTHY` com 10 migrations alinhadas.
2. Resolvidas contradições em `PLANO-EXECUCAO-2026-12-11.md`, `CHECKLIST-LANCAMENTO.md` e `PROXIMOS-PASSOS.md` (especialmente kill switch de `create_order(jsonb)`, 10 migrations e SHA real de Production vs `main`).
3. Adicionada matriz de execução rastreável (P0–P5), critérios de testes obrigatórios e seção de segurança/observabilidade/recuperação em `PLANO-EXECUCAO-2026-12-11.md`.
4. Removidos 18 arquivos `.md` obsoletos/redundantes de `documentacao/`, mantendo apenas os 8 documentos vivos (`ASSETS.md`, `AUDITORIA-SUPABASE-P0-2026-12-12.md`, `CHECKLIST-LANCAMENTO.md`, `DECISOES-PENDENTES.md`, `OPERACAO-ADMIN.md`, `PLANO-EXECUCAO-2026-12-11.md`, `PROXIMOS-PASSOS.md`, `REGISTRO-OPERACIONAL.md`).

### O que não foi feito
- [ ] Alteração de código-fonte, migrations, preços, pedidos ou segredos
- [ ] Novo deploy na Vercel (bloqueado por cota 24h)
- [ ] Fechamento ou sobrescrita da PR #108

---

## Sessão 05/12/2026 (BRT) — Fase B parcial (REST) + script SQL

### O que foi feito

1. Autorização do usuário para tentar Fase B; sem conector Supabase Management/SQL no ambiente do assistente.
2. Read-only via **REST anon** (chave pública do bundle):
   - 18 produtos, todos `price_cents=1412`
   - 5 categorias; 3 zonas ativas
   - `orders` / `order_items` vazios para anon
3. Criado script **100% read-only**: `supabase/scripts/fase-b-readonly-audit.sql`
4. Guia: `documentacao/FASE-B-READONLY.md` (prompt + passos no Dashboard)

### O que não foi feito

- [ ] Executar SQL de grants/TRUNCATE no Dashboard (requer ação no SQL Editor)
- [ ] Aplicar migration de hardening
- [ ] Qualquer escrita no banco

### Conclusão parcial

Catálogo remoto **acessível** e alinhado ao snapshot de preços fictícios. Risco de TRUNCATE público **não reconfirmado** nesta sessão — permanece o finding da auditoria 04/12 até rodar o script.

### Próximo passo

1. Rodar `fase-b-readonly-audit.sql` no SQL Editor e anexar resultados (queries 4, 5 e 8).
2. Aplicar migration de grants no Supabase (`20261205120000_harden_public_privileges.sql`).
3. Reconciliar migrations local × remoto.
4. Validar PATCH admin / idempotência / pedido real.
5. Atualizar preços comerciais e fotos.

---

## Sessão 05/12/2026 (BRT) — continuação: Fase A smoke pós-#76

**Responsável da conta GitHub:** `lnpott`  
**Assistente:** Grok  
**Horário aproximado:** ~03:56 -03

### O que foi feito

1. PR **#77** (docs registro + próximos passos) já estava mergeada; PR **#66** fechada.
2. **Fase A — smoke produção** (somente leitura HTTP):
   - `GET /api/health` → **200** `application/json` `{ status: "ok", service: "turquia-lanches", timestamp }`
   - `GET /` → **200** `text/html` (SPA Turquia Lanches)
   - `POST /api/orders` com body `{}` → **400** `ORDER_REJECTED` / `INVALID_IDEMPOTENCY_KEY` (handler vivo, validação ativa)
   - `GET /api/admin` sem token → **401** `UNAUTHORIZED`
3. Vercel projeto `turquia-marica` (`prj_7POeJLsuXiscd9oFqOGwLsQnjogZ`): deployment produção `READY` (`dpl_5iM47UTNXyqwTL9UrZfeuwXvnMAn`); `nodeVersion` setting **24.x** (engines do repo continua 22.x).
4. Tentativa de iniciar **Fase B** (Supabase read-only): **conector Supabase não disponível** nesta sessão (não listado em conectores disponíveis). Sem SQL read-only novo.

### O que não foi feito

- [ ] Reconsulta de grants/TRUNCATE/policies no remoto (depende de acesso Supabase)
- [ ] Reconciliação de migrations local × remoto
- [ ] Aplicação da migration de grants (staging ou produção)
- [ ] Smoke de checkout no browser (bloqueio visual com catálogo falho)
- [ ] Validação admin com token real
- [ ] Pedido de teste / idempotência com autorização
- [ ] Preços comerciais / fotos

### Evidências

| Check | Resultado |
|-------|-----------|
| Health | 200 JSON ok |
| Homepage | 200 HTML |
| Orders validação | 400 INVALID_IDEMPOTENCY_KEY |
| Admin sem auth | 401 UNAUTHORIZED |
| Supabase API | Indisponível neste ambiente |

### Riscos residuais (inalterados)

1. Grants públicos com TRUNCATE no remoto (baseline 04/12) até Fase B+C.
2. Preços fictícios R$ 14,12.
3. Node Vercel 24.x vs `engines` 22.x (build histórico usou 22.x via package.json).

### Próximo passo permitido

1. Conectar/autorizar acesso Supabase (dashboard SQL ou conector) e executar **somente** consultas read-only de grants/policies/migrations.
2. Ou, com autorização explícita, preparar staging para migration `20261205120000_harden_public_privileges.sql`.

---

## Sessão 05/12/2026 (BRT) — Prioridade 1 código + registro

**Responsável da conta GitHub:** `lnpott`  
**Assistente:** Grok (execução sob pedido explícito)  
**Janela aproximada:** ~03:00–03:50 -03

### O que foi feito

1. Análise da auditoria `documentacao/AUDITORIA-2026-12-04.md` e do plano `documentacao/PLANO_GROK_IMPLEMENTACAO.md`.
2. Plano de melhoria Prioridade 1 definido (seed, checkout provisório, grants, health).
3. Branch `fix/priority1-seed-checkout-grants-health` criada a partir da `main`.
4. Implementação e commits:
   - Seed preserva `products.price_cents` (migration + `apply_remote_full.sql`).
   - `useCatalog` expõe `remoteConfirmed` / `status: provisional|ready`.
   - `CheckoutPage` exige `remoteConfirmed === true` para enviar.
   - Migration nova `20261205120000_harden_public_privileges.sql` (somente no repo).
   - `api/health.js` JSON de liveness.
   - `vercel.json` rewrite exclui `/api/*`.
5. PR **#76** aberta, CI `quality` verde, Vercel preview OK.
6. Merge squash em `main` sob pedido do usuário: commit `d1776064a337d4f3da2c499cd91677451de0ea61` (`merged_by: lnpott`).
7. Pós-merge: `GET https://turquia-marica.vercel.app/api/health` → **200** `application/json`.
8. Registro operacional e `PROXIMOS-PASSOS.md` atualizados (PR #77).

### O que não foi feito (naquela janela)

- [ ] Aplicar migration de grants no Supabase.
- [ ] Reconciliar migrations remoto.
- [ ] Validar PATCH admin / idempotência / pedido real.
- [ ] Preços comerciais e fotos.

### Evidências

| Item | Evidência |
|------|-----------|
| PR #76 | https://github.com/lnpott/Turquia-Marica/pull/76 |
| PR #77 | https://github.com/lnpott/Turquia-Marica/pull/77 |
| SHA referência | `d1776064` (código #76); docs posteriores em main via #77 |

## Revalidação GROK-00/GROK-01 — 05/12/2026 (BRT)

A auditoria read-only atualizada está em [documentacao/AUDITORIA-2026-12-05.md](documentacao/AUDITORIA-2026-12-05.md).

- Supabase voltou a ser confirmado como ACTIVE_HEALTHY, PostgreSQL 17.12 em sa-east-1.
- Estrutura: sete tabelas públicas com RLS; contagens: 5 categorias, 18 produtos, 0 grupos/opções, 3 zonas, 1 pedido e 1 item. Nenhum dado pessoal do pedido foi consultado.
- Todos os 18 produtos estão ativos e com price_cents=1412 (R$ 14,12), valor de teste, não comercial.
- Policies: cinco policies permissivas de SELECT para public; quatro com USING(true), uma de zonas com active=true. Nenhuma policy em orders/order_items.
- anon e authenticated mantêm SELECT/INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER efetivos nas sete tabelas. RLS não bloqueia TRUNCATE.
- Sequence orders_order_number_seq mantém USAGE/SELECT/UPDATE para anon/authenticated.
- Default ACLs amplas persistem para objetos criados por postgres e supabase_admin.
- create_order(jsonb) segue SECURITY DEFINER, search_path=public, EXECUTE apenas para service_role entre os papéis consultados.
- handle_updated_at() continua com proconfig NULL e EXECUTE público; três triggers a chamam. O advisor de segurança continua apontando search_path mutável.
- Histórico remoto: init_schema, delivery_zones_and_triggers, create_order_rpc (timestamp remoto diferente do local), fix_handle_updated_at_search_path e create_order_grants (timestamp remoto diferente do local). A migration local align_products_menu_seed não consta no histórico remoto.
- Advisors também apontam duas FKs sem índice de cobertura e seis índices unused; não remover índices só por esse sinal.
- GitHub main auditada em 026040bf6966d9268755c150a6454bbc2499b6d3, PRs #79 e #80 merged, nenhuma PR aberta. Vercel production READY no mesmo commit; check Vercel success.

### Resultado dos lotes
- GROK-00: concluído.
- GROK-01: concluído no escopo read-only. Diff textual integral das migrations remotas não foi possível porque o conector retorna histórico e schema efetivo, não os arquivos SQL remotos.
- GROK-02: bloqueado até staging isolado, revisão da migration e autorização explícita.

Nenhuma escrita foi feita no banco. A migration 20261205120000_harden_public_privileges.sql continua não aplicada e não autorizada para produção.


---

## Sessão 11/12/2026 (BRT) — revalidação P0/P1/P2 e readiness

### O que foi confirmado

1. GitHub:
   - PR #92 merged (`ce846fc`), PR #94 merged (`dbd72e4`) e PR #95 merged (`2d47bb7`).
   - PR #93 encerrada sem merge, supersedida pela PR #95.
   - `main` no commit `2d47bb71d8dda90e666551fec74c0a6a27a206eb`.
   - Diretório `supabase/migrations` contém exatamente as oito versões do ledger remoto.
2. Supabase:
   - Projeto `ACTIVE_HEALTHY`, PostgreSQL 17.12.
   - Oito tabelas presentes e RLS habilitado nas oito.
   - Branch `main` reporta `FUNCTIONS_DEPLOYED` e preview `ACTIVE_HEALTHY`.
   - `create_order(jsonb)` executável por `service_role`; sem EXECUTE para `anon`/`authenticated`.
   - Risco residual de default ACL `supabase_admin` mantido documentado, sem tentativa de elevação.
3. Vercel:
   - Production deployment `READY`, commit `2d47bb7`.
   - Variáveis essenciais de produção constam configuradas; valores secretos não foram lidos.
   - `GET /api/health` 200; `GET /api/admin` sem token 401; `GET /api/orders` 405 com Allow POST.
   - `GET /api/products` e `GET /api/delivery-zones` retornaram 404 porque não existem como rotas serverless; o frontend lê essas tabelas diretamente pelo cliente Supabase. Não são endpoints esperados.
   - Runtime errors Vercel: nenhum cluster retornado na janela de 24h.
4. CI do commit `2d47bb7`: Quality #280 success; `npm run check` e Playwright E2E concluídos com sucesso.

### Alterações nesta branch

- Criado `api/ready.js`: probe read-only com cliente público para catálogo/entrega e service role para relações administrativas. Usa `limit(0)`, sem ler linhas de pedidos ou alterar dados.
- Criado `tests/ready-api.test.js`: cobre readiness 200, env ausente, falha pública, falha backend e método inválido.
- Documentação atualizada para refletir os estados reais e distinguir liveness de readiness.

### O que não foi feito

- Nenhuma migration/SQL de escrita aplicada ao Supabase.
- Nenhuma alteração em grants, RLS, policies ou default ACL.
- Nenhum secret foi descriptografado, alterado ou exposto.
- Nenhum produto, preço, zona, pedido ou dado comercial foi alterado.
- Nenhum pedido de teste ou pedido real foi criado.
- Nenhum deploy de produção foi promovido manualmente.

### Próximos gates

1. CI da branch e Preview READY.
2. `GET /api/ready` 200 em Preview.
3. Teste visual do catálogo remoto e bloqueio do checkout em Preview.
4. Testes controlados de RPC/idempotência sem pedidos reais.
5. Aceite comercial da loja.


### Complemento — resultado CI/Preview da PR #96

1. PR #96: `GET /api/ready` HTTP 200 no Preview `dpl_C3GKfbwDFB9oFdCaumgUU4yAuMwQ`, commit `8582134`.
2. Checks reportados: catálogo público `ok`; tabelas de pedidos `blocked` para anon; relações administrativas `ok` com service_role.
3. Smoke adicional: homepage 200, health 200, admin sem token 401, orders GET 405.
4. CI Quality #283 concluído com sucesso: `npm run check` e Playwright E2E.
5. SQL read-only revalidou grants: anon/authenticated sem SELECT/INSERT/UPDATE/DELETE nas três tabelas de pedidos; service_role com privilégios operacionais.
6. Nenhum pedido foi criado. P2 ainda exige validação funcional do checkout, RPC/idempotência e admin autenticado.


### Pós-merge PR #96 e smoke em produção — 11/12/2026 (BRT)

1. PR #96 merged por squash no commit `24dc0f450f5ccf9dc87d40e7ad72a15c6089d26f`.
2. Vercel Production deployment `dpl_48Jy2DzphmPKiSvERj3behVcN7NR` READY.
3. `GET /api/ready` produção HTTP 200 com `publicCatalog=ok`, `publicOrders=blocked`, `serverAdmin=ok`.
4. Homepage 200; `/api/health` 200; `/api/admin` sem token 401; `/api/orders` GET 405.
5. CI Quality #284 success, incluindo `npm run check` e 44 testes Playwright E2E aprovados.
6. CI de push main #285 estava em execução no horário deste registro.
7. Nenhuma escrita no Supabase, nenhum pedido criado e nenhum preço/segredo alterado.


### Sessão 12/12/2026 — pós-merge PR #98

1. PR #98 merged por squash na `main`, commit `d9f138b2aee6ca468dc3d6559016a04ef718c272`.
2. CI Quality #289 success; `npm run check` aprovado, 108 testes unitários e 44 testes Playwright E2E aprovados.
3. Correções: limites de opcionais no orçamento; normalização de IDs; rejeição de duplicidades; descarte de linhas inválidas do carrinho persistido; validação estrita da resposta RPC; tratamento de falhas administrativas e limites de consultas.
4. Preview `dpl_Bqp5hfLAN3ALj9UqTLzELrahSHPY` READY no commit `898cfd7`; smoke homepage 200, health 200, ready 200, admin sem token 401, orders GET 405.
5. Check Vercel do merge falhou pelo limite de builds Hobby. A última Production observada permanece no commit `1c65b3947c835adc5d97bd6048d0431940272885` (PR #97); não declarar PR #98 em produção.
6. Nenhuma escrita Supabase, nenhum pedido criado, nenhum preço ou secret alterado.
7. P2 permanece parcial: faltam testes integrados de checkout/RPC/idempotência e painel com token válido, sem pedido comercial.

### Complemento — probes negativos RPC e readiness — 12/12/2026

1. Executados sete cenários negativos em public.create_order(jsonb) com DO/PLpgSQL, capturando e conferindo os códigos de validação: INVALID_IDEMPOTENCY_KEY, MISSING_CUSTOMER_FIELDS, INVALID_PAYMENT_METHOD, EMPTY_CART, DELIVERY_ZONE_UNAVAILABLE, INVALID_QUANTITY e DUPLICATE_OPTIONS.
2. O bloco concluiu sem falha; todos os casos foram rejeitados antes de inserir pedido.
3. Contagens após o teste: orders=1, order_items=1, order_item_options=0, iguais às contagens anteriores.
4. Production /api/ready HTTP 200: publicCatalog=ok, publicOrders=blocked, serverAdmin=ok.
5. Não foi exercitado o caminho válido de criação/replay nem o painel com token válido. Nenhum pedido novo ou dado comercial foi criado/alterado.

### Caminho válido RPC + replay revertidos e smoke Production — 12/12/2026

1. Executado create_order(jsonb) duas vezes na mesma transação com a mesma chave de idempotência. Primeira resposta replay=false; segunda replay=true; mesmo orderId/orderNumber; ambos snapshots com 1 item; totais consistentes.
2. Transação explicitamente revertida com ROLLBACK. A chave de teste não existe após rollback.
3. Contagens finais preservadas: orders=1, order_items=1, order_item_options=0.
4. Valores do produto/taxa usados no teste (1412/500 centavos) são valores técnicos existentes no banco e não foram tratados como preços comerciais.
5. Smoke Production: homepage 200, health 200, ready 200, admin sem token 401, orders GET 405 com Allow POST.
6. PR #98 permanece merged, mas seu deploy de produção não foi criado devido ao limite de builds Hobby. Smoke refere-se à versão atualmente publicada, não prova publicação do código PR #98.

### Correção de evidência Vercel — 12/12/2026

A revisão posterior do SHA da Preview mostrou que o deployment dpl_Bqp5hfLAN3ALj9UqTLzELrahSHPY foi construído no commit 898cfd7, que é anterior ao merge d9f138b. A comparação entre esses commits identifica alterações em 11 arquivos, incluindo api/admin.js, api/orders.js, api/lib/orderPayload.js, src/contexts/CartContext.jsx e src/lib/quoteCart.js. Portanto, esse Preview NÃO contém toda a implementação merged da PR #98 e NÃO pode ser promovido para Production.

A última Production observada permanece no commit 1c65b3947c835adc5d97bd6048d0431940272885 (PR #97). O smoke atual confirma a saúde/readiness dessa versão publicada, não a PR #98. O deploy correto depende de novo build a partir da main/commit d9f138b quando a cota Hobby permitir. Não promover o Preview antigo.

## Pós-merge PR #99 — opções e kill switch — 12/12/2026

- PR #99 merged por squash no commit 4d9f05808bb8e5c20fb956cdd3770b2ce25f0142.
- Implementa diálogo acessível de seleção de opcionais, limites min/max por grupo, acréscimos no carrinho e mensagens de bloqueio.
- Normalização de IDs de opcionais foi corrigida para remover espaços antes da detecção de duplicidade em CartContext, quoteCart e API; testes cobrem duplicidade após trim.
- Kill switch: VITE_CHECKOUT_ENABLED=false e CHECKOUT_ENABLED=false em Production e Preview. O frontend e a API só permitem checkout com valor explícito true.
- Migrations 20261212025015 e 20261212025308 já aplicadas no Supabase e agora versionadas no Git. Ledger remoto contém 10 migrations; main contém os mesmos 10 arquivos.
- SQL read-only: anon/authenticated/service_role sem EXECUTE de create_order(jsonb); service_role sem INSERT nas três tabelas de pedidos, mantendo SELECT/UPDATE para administração.
- Nenhum pedido criado/alterado; nenhum dado comercial alterado.
- CI Quality do commit 4d9f058 está em execução/aguardando conclusão neste registro.
- Não há deployment Vercel para o commit 4d9f058. Production continua no commit 1c65b3947c835adc5d97bd6048d0431940272885. O smoke atual (homepage/health/ready 200, admin sem token 401, orders GET 405) refere-se à versão antiga publicada.
- O Preview dpl_Bqp5hfLAN3ALj9UqTLzELrahSHPY é do commit 898cfd7 e difere do merge PR #98 em 11 arquivos; não promover. A cota Hobby bloqueia novos builds. Não fazer upgrade.
- Checkout deve permanecer desativado até confirmação comercial explícita e migration de reativação revisada.


- Atualização CI main pós-merge PR #99: Quality #293 success; npm run check e Playwright E2E concluídos com sucesso.

## Pós-deploy Production da main — 12/12/2026

- Deployment Vercel Production READY: dpl_ECJRaCDAebB6fHJVs5HAjrCEfBfq.
- Commit publicado: 6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7; alias principal turquia-marica.vercel.app atualizado.
- Smoke Production:
  - homepage HTTP 200;
  - /api/health HTTP 200;
  - /api/ready HTTP 200, checkoutEnabled=false, publicCatalog=ok, publicOrders=blocked, serverAdmin=ok;
  - /api/admin sem token HTTP 401;
  - /api/orders GET HTTP 405, Allow: POST.
- A versão com as PRs #98 e #99 está agora publicada. O Preview antigo dpl_Bqp5hfLAN3ALj9UqTLzELrahSHPY (commit 898cfd7) não foi promovido; a Production foi construída da main correta.
- CI main Quality #293: success; npm run check e Playwright E2E aprovados.
- Checkout continua bloqueado deliberadamente por ambos os kill switches false e pelas permissões do Supabase. Não reativar sem aprovação comercial explícita, dados oficiais e migration revisada.
- Supabase: 10/10 migrations locais/remotas alinhadas; service_role sem EXECUTE da RPC e sem INSERT direto em tabelas de pedidos, com SELECT/UPDATE administrativo preservados.
- Nenhum pedido comercial criado; nenhum preço/dado comercial alterado; nenhum secret lido ou alterado; sem upgrade de plano.


---

## Sessão 12/12/2026 (BRT) — catálogo com preço único e sincronização

### O que foi feito

1. Criada branch `fix/catalog-sync-single-price-2026-12-12` a partir da `main`.
2. Removido o fallback local de produtos/preço de R$ 29,90. Em falha/timeout, a vitrine não apresenta preço alternativo e o estado remoto fica indisponível.
3. Implementada atualização compartilhada do catálogo a cada 15 segundos com aba visível, no retorno de foco/visibilidade e após evento disparado pelo painel.
4. Painel passou a aplicar a resposta confirmada do PATCH à própria lista e notificar a vitrine aberta, sem novo deploy.
5. Estados de indisponibilidade ajustados no cardápio e na sacola.
6. Adicionado teste Vitest para ausência de fallback e atualização do preço remoto por evento.
7. Supabase consultado em modo somente leitura: a publicação `supabase_realtime` não inclui `products` nem `categories`; optou-se por polling, sem alterar publicação ou schema.

### O que não foi feito

- [ ] Nenhum preço/produto/categoria/pedido alterado no banco.
- [ ] Nenhuma migration aplicada.
- [ ] Nenhum pedido de teste criado.
- [ ] Nenhum segredo ou token lido/alterado.
- [ ] Checkout continua desativado.
- [ ] `npm run check` e E2E ainda aguardam execução/CI nesta branch.
- [ ] Produção ainda não foi atualizada; aguarda CI, revisão e integração.

### Critério para concluir

CI verde, preview validado sem criar pedidos, PR integrada e deployment Production READY no commit integrado. Se o limite de builds Hobby impedir o deploy, registrar o bloqueio e não promover preview antigo.


## Sessão 12/12/2026 — pesquisa de mercado e decisão de preço único

### O que foi feito

1. Auditoria do fluxo existente `/admin` → PATCH autenticado `/api/admin` → `products.price_cents`.
2. Pesquisa exploratória de cardápios públicos de Maricá, registrada como contexto, sem transformar comparáveis em preços comerciais.
3. Corrigida a referência da Cantina Burger: Bacon Supremo 170 g a R$ 49,90; R$ 57,85 refere-se ao burger Sertão, não ao mínimo da categoria.
4. Alinhada a documentação à decisão explícita do responsável: um único preço vigente por produto; sem estados provisório/aprovado/pendente, sem múltiplos preços e sem histórico comercial novo.
5. Preservado o contexto operacional canônico, com a decisão de preço único acrescentada ao final.

### O que não foi feito

- Nenhum preço, produto, pedido ou snapshot foi alterado no Supabase.
- Nenhuma migration ou DDL foi criada/aplicada.
- Nenhuma credencial foi lida ou alterada.
- Nenhuma alteração de checkout; continua desativado.
- Pesquisa de mercado não foi usada para precificar automaticamente nenhum produto.

### Próximo passo

Validar e integrar a PR #105, que trata da sincronização técnica do catálogo. A documentação de mercado permanece apenas como referência contextual.

**Base auditada originalmente:** `main` em `6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7`. **Estado atual:** decisões e estado técnico devem ser revalidados contra `main` antes de merge.


---

## Pós-merge PR #105 — catálogo com preço único — 12/12/2026

### O que foi feito

1. PR #105 integrada à `main` por squash no commit `7a8e96f2cf00cc587e064f09d9214d934deb5f02`.
2. PR #104 encerrada como supersedida; seu conteúdo documental corrigido (pesquisa local, referência Cantina Burger, handoff e contexto canônico) foi incorporado à PR #105.
3. GitHub Actions Quality #332 concluído com sucesso: `npm run check` e Playwright E2E.
4. Confirmado por SQL somente leitura após merge: 18 produtos, 0 preços nulos e 5 categorias.
5. Mantida a publicação `supabase_realtime` sem `products` e `categories`; sincronização do catálogo ocorre por polling a cada 15 segundos e evento após PATCH do painel.

### O que não foi feito

- Nenhum preço, produto, categoria, pedido ou snapshot foi alterado no Supabase.
- Nenhuma migration, DDL ou publicação Realtime foi aplicada.
- Nenhuma credencial foi lida ou alterada.
- Checkout permanece desativado.
- Não foi possível publicar o commit integrado na Vercel: o deployment automático foi bloqueado pelo limite diário de mais de 100 deployments no plano Hobby.
- Production observada permanece no commit `6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7`; não afirmar que a nova implementação está ao vivo.

### Próximo passo

Aguardar a liberação da cota Vercel, publicar o commit `7a8e96f` e validar homepage, `/api/health`, `/api/ready`, catálogo remoto e painel com token válido, sem criar pedido real.


---

## Sessão 12/12/2026 (BRT) — registro obrigatório antes da publicação pós-PR #105/#106

### O que foi confirmado

1. PR #105 merged por squash: `7a8e96f2cf00cc587e064f09d9214d934deb5f02`.
2. PR #106 merged por squash: `385cd7695b721e8272b73719a65c45f1157aa9c5`; este SHA foi confirmado como o `main` atual.
3. PR #104 encerrada como supersedida; seu conteúdo documental corrigido foi incorporado à #105.
4. CI Quality #332 e #334: success, com `npm run check` e Playwright E2E.
5. Supabase consultado em modo somente leitura: 18 produtos, 0 preços nulos e 5 categorias.
6. Vercel Production ainda observada no commit `6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7`. A criação do deployment novo foi bloqueada pelo limite diário de deployments do plano Hobby.

### O que não foi feito

- Nenhuma publicação/novo deployment de Production do commit `385cd7695b721e8272b73719a65c45f1157aa9c5`.
- Nenhum smoke test da versão nova em Production.
- Nenhum teste real do PATCH administrativo com token válido; não declarar o fluxo autenticado comprovado.
- Nenhuma escrita no Supabase, migration, alteração de produto/preço/categoria/pedido ou snapshot.
- Nenhuma credencial/token foi lido, alterado ou exposto.
- Nenhum pedido foi criado; checkout permanece desativado.

### Gate obrigatório antes de qualquer deploy

1. Este registro documental deve ser integrado à `main` antes de iniciar publicação ou smoke test de Production.
2. Depois da integração, reconsultar a cota/estado Vercel; não contornar limite Hobby, não fazer upgrade e não promover Preview de SHA diferente.
3. Quando a cota permitir, publicar exatamente a `main` atual e confirmar deployment `READY` no SHA esperado.
4. Só então executar smoke read-only: homepage, `/api/health`, `/api/ready`, catálogo remoto e `/admin` sem autenticação (esperado 401).
5. A validação do PATCH autenticado depende de token válido fornecido/autorizedo pelo responsável; nunca registrar ou exibir o token. Não alterar preço real sem autorização explícita.
6. Não criar pedido de teste ou real. Não ativar checkout.

**Regra permanente reforçada:** registrar em documentação versionada o que foi feito, o que não foi feito, evidências, bloqueios e próximo gate antes de avançar para a etapa seguinte. Nenhuma fase será declarada concluída sem evidência.

 
## Consolidação Gemini + auditoria operacional — 12/12/2026 (BRT)

Consolidação de decisões e estado observado em `documentacao/STATUS-OPERACIONAL-2026-12-12.md`.

### Feito
- Confirmada a decisão de preço único em `products.price_cents`; o painel `/admin` permanece como único canal de edição.
- Registrada a pesquisa de mercado apenas como referência contextual, sem copiar preços nem alterar os 18 produtos.
- Estado observado: Supabase `ACTIVE_HEALTHY`; 18 produtos, 5 categorias, 3 zonas e 1 pedido histórico preservados.
- GitHub `main` no commit `ca475dd9971b8e14cf24282cf503dab50b532082`; Quality #347 success; PR #105 integrada e PR #104 supersedida.
- Vercel Production READY em `dpl_Frf1341tNxJBaqfoJTbPD8WBjh3a`, commit `ca475dd`, alias `turquia-marica.vercel.app`.
- Configuração do projeto Vercel enviada para Node.js `22.x` e região de funções `gru1`; a região efetiva ainda precisa ser confirmada em deployment posterior.

### Não feito / não comprovado
- Nenhum PATCH autenticado de preço foi executado nesta sessão; persistência e atualização visual ponta a ponta continuam pendentes.
- Nenhum preço, produto, pedido, migration ou secret foi alterado.
- Preços oficiais e dados comerciais ainda dependem de confirmação da loja.
- Default ACL residual de `supabase_admin` não foi corrigido por falta de membership administrativo.
- Checkout permanece desativado; não foi criado pedido de teste; nenhum upgrade pago foi realizado.

### Próximos gates
1. PATCH controlado no `/admin` com credencial fornecida pelo responsável, sem registrar o token.
2. Confirmar persistência em `products.price_cents` e atualização da vitrine, sem alterar preço comercial real.
3. Coletar aceite comercial da loja.
4. Verificar Node 22 e região `gru1` em deployment posterior, respeitando a cota Hobby.
5. Manter checkout bloqueado até aceite e validação integrada.


 
## Auditoria complementar Supabase + Vercel + PR #111 — 12/12/2026 (BRT)

- PR #111 aberta e mergeável. Revisão Codex apontou finding P2 porque TURQUIA_AI_CONTEXT.md estava desatualizado; handoff foi sincronizado nesta branch.
- PR #111 check Vercel success. Preview final dpl_CMDBZLRAbAuv29SPe1WAFhsuX1vB READY no commit 4634807, região gru1. Um deployment anterior da mesma branch foi cancelado.
- Production continua no deployment dpl_Frf1341tNxJBaqfoJTbPD8WBjh3a, commit ca475dd, região iad1. Node.js 22.x configurado no projeto.
- Supabase ACTIVE_HEALTHY; 11 migrations; 18 produtos, 5 categorias, 3 zonas e 1 pedido histórico. Todos os produtos têm price_cents=1412 (dado de teste).
- Migration 20261212063819_enable_order_creation_rpc reabilitou EXECUTE da RPC create_order(jsonb) para service_role. ACL SQL confirmou anon/authenticated sem EXECUTE; função SECURITY DEFINER com search_path vazio.
- Grants diretos: anon/authenticated sem grants nas tabelas de pedidos; service_role possui SELECT/UPDATE/DELETE/TRUNCATE, mas não INSERT direto. A criação via RPC pode ocorrer se o gate backend estiver habilitado.
- Vercel Production mantém os dois gates de checkout false. Preview tem os dois gates true e variáveis de conexão Supabase/service role. O destino do banco de Preview não foi validado; não criar pedidos de teste até confirmar isolamento.
- Default ACL de supabase_admin continua concedendo privilégios amplos para objetos futuros a anon/authenticated; sessão postgres sem membership administrativo.
- Advisors: Health sem findings; Security somente INFO de RLS sem policy em orders/order_items/order_item_options; Performance cinco índices sem uso (INFO). Nenhuma migration ou privilégio foi alterado.
- Nenhum pedido, preço, produto, migration ou secret foi alterado; variáveis consultadas sem descriptografar.

Próximas ações: (1) confirmar isolamento Supabase Preview; (2) corrigir default ACL por via suportada; (3) avaliar remoção de DELETE/TRUNCATE da service_role; (4) testar admin/PATCH com autorização; (5) validar região gru1 em Production quando permitido.

- Limite de smoke: não foi possível executar HTTP direto em /, /api/health ou /api/ready nesta sessão; não reutilizar evidência histórica como teste atual. PR #111 commit 8cc324f: check Vercel SUCCESS e Preview READY em gru1, sem equivaler a smoke de Production.


### Complemento — commit e atualização da issue #114 (13/12/2026)

- Documentação consolidada na branch docs/turquia-alignment-2026-12-13, commit 510280e85b5f0a567fbfb127204b883ffc91ec0b.
- Arquivos atualizados: README.md, ROADMAP.md, TURQUIA_AI_CONTEXT.md, AGENTS.md e este registro; novo documentacao/TURQUIA-ALIGNMENT.md.
- Issue #114 atualizada para refletir a ordem P0–P4 e impedir PATCH de teste em Production antes dos gates de segurança/ambiente.
- A Vercel não retornou deployments para a branch de documentação; nenhum deploy foi iniciado pela sessão.
- O check Supabase Preview do commit foi SKIPPED porque a branch não está associada a uma Supabase Branch. Abrir PR pode disparar a criação automática de banco Preview pelo GitHub App do Supabase; por isso, a PR foi retida até confirmar que isso não gera custo adicional ou até existir autorização específica. Não foi criada branch/banco Supabase.
- A solicitação para desativar Preview deployments foi enviada à Vercel, mas o conector não expõe o campo no read-back; confirmar no painel antes de considerar o bloqueio operacionalmente comprovado.
- Não houve alteração em código de aplicação, migrations, schema, grants, preços, pedidos, secrets ou configuração de checkout.
