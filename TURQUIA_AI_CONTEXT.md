# Estado operacional vigente — auditoria 12/12/2026 (BRT)

> Este checkpoint é o estado atual. As seções históricas abaixo permanecem como histórico e não devem ser usadas como estado vigente quando divergirem deste bloco.

- GitHub main/base desta PR: ca475dd9971b8e14cf24282cf503dab50b532082. PR #111 aberta para documentação; não integrada.
- Vercel Production: dpl_Frf1341tNxJBaqfoJTbPD8WBjh3a READY no commit ca475dd, região iad1. Preview PR #111 dpl_CMDBZLRAbAuv29SPe1WAFhsuX1vB READY no commit 4634807, região gru1; não é Production.
- Supabase sxpsewnfgpkppqivzvcc: ACTIVE_HEALTHY, 11 migrations, 18 produtos, 5 categorias, 3 zonas e 1 pedido histórico.
- Preços: os 18 produtos estão em R$ 14,12 (dados de teste). products.price_cents continua sendo a única fonte; editar apenas pelo /admin após validação e aceite comercial.
- RPC create_order(jsonb): SECURITY DEFINER, search_path vazio, EXECUTE apenas para service_role (também postgres); anon/authenticated sem EXECUTE. A migration 20261212063819_enable_order_creation_rpc reabilitou o acesso server-side.
- Checkout Production permanece desativado: VITE_CHECKOUT_ENABLED=false e CHECKOUT_ENABLED=false. Preview está com ambos true e possui credenciais Supabase no ambiente. Não criar pedidos em Preview até confirmar que o banco de destino é isolado.
- Risco P1: default ACL de supabase_admin concede privilégios amplos para objetos futuros no schema public a anon/authenticated; sessão atual não tem membership administrativo para corrigir.
- service_role não tem INSERT direto nas tabelas de pedidos, mas tem DELETE/TRUNCATE além de SELECT/UPDATE; revisar menor privilégio.
- Não foi feito PATCH administrativo autenticado, nem teste visual de sincronização, nem criação de pedido.
- Nenhum dado comercial, pedido, migration, secret ou variável foi alterado nesta auditoria.

Próxima ordem: isolar/confirmar o banco de Preview; tratar default ACL e privilégios excessivos; validar /admin e PATCH controlado; confirmar dados comerciais; depois validar região de Production em deployment permitido. Consultar documentacao/STATUS-OPERACIONAL-2026-12-12.md e documentacao/PLANO-EXECUCAO-2026-12-11.md para evidências e gates completos.

---

# TURQUIA_AI_CONTEXT.md — Contexto canônico para agentes de IA

## Atualização pós-merge — 12/12/2026

- `main` recebeu PR #105 por squash: `7a8e96f2cf00cc587e064f09d9214d934deb5f02`.
- PR #105: Quality #332 passou em `npm run check` e `npm run test:e2e`.
- PR #104 foi fechada como supersedida; pesquisa local e documentação corrigida foram incorporadas à PR #105.
- `products.price_cents` permanece o único preço vigente; sem status de aprovação, preço alternativo ou migration comercial.
- Supabase verificado em modo somente leitura após merge: 18 produtos, nenhum `price_cents` nulo, 5 categorias. Nenhum dado foi alterado.
- Vercel Production ainda está no commit `6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7`; o novo deployment foi bloqueado pelo limite diário de deployments Hobby. Não declarar o código publicado até deployment READY e smoke test.
- Checkout permanece desativado.


> **Leitura obrigatória antes de qualquer trabalho neste repositório.**
> Última consolidação operacional: 12/12/2026 (BRT), pós-merge PR #105.
> Fonte operacional vigente: [Plano de execução e recuperação](documentacao/PLANO-EXECUCAO-2026-12-11.md).

## Identidade e objetivo

Turquia Lanches — site institucional, catálogo e pedidos da loja em Parque Nanci, Maricá/RJ.

Produção: https://turquia-marica.vercel.app/  
GitHub: `lnpott/Turquia-Marica`  
Vercel: `turquia-marica`  
Supabase: `turquia-lanches`, ref `sxpsewnfgpkppqivzvcc`, região `sa-east-1`.

Supabase é a fonte persistente de catálogo, preços, zonas e pedidos. O navegador não define valores financeiros. WhatsApp é canal complementar após persistência e não prova que a loja aceitou ou recebeu o pedido.

## Estado observado em 11/12/2026 (BRT)

| Componente | Evidência atual | Estado |
|---|---|---|
| GitHub `main` | Commit `24dc0f450f5ccf9dc87d40e7ad72a15c6089d26f` | Atual |
| PR #92 | Merged | Allowlist corrigida em documentação; validação runtime pendente |
| PR #94 | Merged | Oito migrations locais alinhadas ao ledger remoto |
| PR #95 | Merged | Plano e auditoria P0 publicados |
| PR #96 | Merged | Commit `24dc0f4`; readiness e smoke 200 em produção |
| PR #93 | Fechada sem merge | Supersedida pela PR #95 |
| Supabase principal | `ACTIVE_HEALTHY`, PostgreSQL 17.12 | Oito tabelas com RLS; ledger reconciliado |
| Branch Supabase `main` | `FUNCTIONS_DEPLOYED`; preview `ACTIVE_HEALTHY` | Não resetar/rebasear sem diagnóstico |
| Vercel Production | `READY`, commit `24dc0f4` | `/api/ready` 200 em produção |
| `/api/health` | HTTP 200 | Liveness apenas |
| `/api/admin` sem token | HTTP 401 | Proteção observada |
| `/api/orders` GET | HTTP 405, Allow POST | Método esperado |
| Preview PR #96 `/api/ready` | HTTP 200 | Catálogo ok; pedidos negados a anon; admin backend ok |
| Vercel runtime errors | Nenhum na janela de 24h consultada | Sem cluster retornado |

Consulta read-only confirmou oito tabelas com RLS, grants públicos de leitura somente no catálogo/entrega, tabelas de pedidos sem grants/policies para `anon`/`authenticated`, e `create_order(jsonb)` executável somente por `service_role`. Oito versões de migration remotas correspondem aos oito arquivos executáveis locais.

Risco residual: default ACL do role interno `supabase_admin` permanece amplo para objetos futuros. A sessão `postgres` não tem membership administrativo. Não tentar `SET ROLE`, auto-concessão ou contorno.

## Implementações já existentes no repositório

- Catálogo remoto e fallback local explicitamente provisório.
- Checkout bloqueia envio se catálogo/preço remoto não está confirmado.
- API de pedidos e RPC transacional `create_order(jsonb)`.
- Idempotência e snapshots de itens/opcionais.
- API e painel administrativo protegidos por `ADMIN_TOKEN`.
- Migration de hardening de privilégios/RLS e migration GROK-03 de snapshots.
- PRs #76, #83, #85, #87, #88, #90 e #91 integradas; #89 encerrada sem merge.
- PR #92 foi merged em 12/12/2026 após corrigir a allowlist administrativa e documentar o risco residual de `supabase_admin`.

Implementação no código não equivale a integração validada enquanto os objetos necessários não estiverem expostos na Data API e o fluxo completo não passar nos smoke tests.

## Plano obrigatório

Leia e siga [documentacao/PLANO-EXECUCAO-2026-12-11.md](documentacao/PLANO-EXECUCAO-2026-12-11.md). Ordem:

1. **P0:** reconciliação do ledger concluída no Git pela PR #94. Branch Supabase agora reporta `FUNCTIONS_DEPLOYED` e preview `ACTIVE_HEALTHY`. ACL de `supabase_admin` permanece como risco residual administrativo, sem tentativa de elevação.
2. **P1:** PR #92 merged. A validação runtime deve comprovar o acesso real pela Data API: cliente anônimo somente ao catálogo/entrega e service role no backend às tabelas administrativas. A autorização é determinada por schema exposto, GRANTs e RLS, não apenas por um checklist visual de tabelas. Manter pedidos sem grants/policies públicos e `handle_updated_at()` sem exposição como endpoint.
3. **P2:** validar catálogo, checkout, RPC, snapshots, idempotência e admin. A PR #96 adiciona `/api/ready`; Preview respondeu 200, validando catálogo público, negação de pedidos para anon e relações administrativas com service_role. CI Quality #283 passou, incluindo `npm run check` e Playwright E2E.
4. **P3:** confirmar dados comerciais e operacionais com a loja.
5. **P4:** manter documentação sincronizada e evidências rastreáveis.
6. **P5:** piloto controlado e lançamento após todos os gates e aceite da loja.

## Segurança e preservação

- Não expor `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_TOKEN` ou credenciais.
- Não criar outro projeto Supabase para substituir o existente.
- Não executar reset, drop, truncate, seed, `db push` ou `migration repair` sem diagnóstico, revisão de impacto, plano de rollback e autorização específica.
- Não alterar preços de teste, preços comerciais, pedidos ou snapshots históricos.
- Não criar pedido real sem autorização operacional.
- Não conceder acesso público a `orders`, `order_items` ou `order_item_options`.
- Não tentar contornar privilégios do role interno `supabase_admin`.
- Não inventar dados comerciais ou tratar preços de teste de R$ 14,12 como oficiais.
- Custo adicional autorizado como objetivo: R$ 0 / US$ 0. Não contratar nada sem autorização.

## Documentos de referência

- `documentacao/PLANO-EXECUCAO-2026-12-11.md`: plano operacional atual, P0–P5.
- `GUIA.md`: estado técnico e histórico de evidências.
- `ROADMAP.md`: escopo do produto e fases.
- `documentacao/PROXIMOS-PASSOS.md`: ação operacional imediata.
- `documentacao/DECISOES-PENDENTES.md`: decisões comerciais e confirmações da loja.
- `documentacao/CHECKLIST-LANCAMENTO.md`: gates de lançamento.
- `documentacao/REGISTRO-OPERACIONAL.md`: log de execução.
- `AGENTS.md`: regras de agentes.

## Regra de trabalho

Investigue a realidade antes de agir. Diferencie claramente:
- implementado no código;
- aplicado no serviço remoto;
- validado por teste;
- confirmado pela loja;
- apenas planejado.

Atualize o registro operacional em toda sessão. Não declare fase concluída sem evidência. Faça alterações em branch e PR, valide o diff e pare no escopo autorizado.


## Histórico de configuração Data API — correção de interpretação

A revisão técnica da documentação oficial do Supabase esclarece que a Data API combina três controles distintos: Data API habilitada, schema exposto (por exemplo, `public`) e GRANTs/PostgreSQL RLS por papel. Não se deve tratar a interface como uma allowlist independente por tabela quando o controle efetivo é feito por schema, privilégios e policies.

Para esta aplicação:
- Cliente `anon`: leitura de catálogo/entrega conforme policies existentes.
- Backend `service_role`: acesso às tabelas necessárias à administração e à RPC.
- `orders`, `order_items` e `order_item_options`: sem grants/policies diretos para `anon`/`authenticated`.
- `create_order(jsonb)`: EXECUTE somente para `service_role`.
- `handle_updated_at()`: função de trigger, não deve ser usada como endpoint.
- Não ativar grants automáticos amplos nem conceder acesso público às tabelas de pedidos.

A configuração efetiva da Data API foi validada em Preview e Production por chamadas reais em `/api/ready`: catálogo público acessível, pedidos bloqueados para anon e relações administrativas acessíveis somente via service_role. Não foi necessário alterar o Dashboard nem conceder novos privilégios.

## Estado final após PR #96 — 11/12/2026 (BRT)

- GitHub `main`: `24dc0f450f5ccf9dc87d40e7ad72a15c6089d26f`.
- PRs #92, #94, #95 e #96 merged; PR #93 fechada sem merge por supersedência.
- Supabase `ACTIVE_HEALTHY`; oito tabelas com RLS e ledger local/remoto alinhado. Branch Supabase `main` em `FUNCTIONS_DEPLOYED`, preview `ACTIVE_HEALTHY`.
- Vercel Production deployment `dpl_48Jy2DzphmPKiSvERj3behVcN7NR` READY.
- `GET /api/ready` produção 200: catálogo público ok, pedidos bloqueados para anon e relações administrativas backend ok.
- Smoke produção: homepage 200, health 200, admin sem token 401, orders GET 405.
- CI Quality #284 success; `npm run check` e 44 testes Playwright E2E passaram.
- Default ACL de `supabase_admin` permanece risco residual administrativo, sem tentativa de elevação.
- Nenhum pedido foi criado e nenhum dado comercial foi alterado.

### Resultado da validação PR #96 — 11/12/2026 (BRT)

- Preview `dpl_C3GKfbwDFB9oFdCaumgUU4yAuMwQ` READY no commit `8582134659590227e7a39329d67e06cc7f07c320`.
- `GET /api/ready` HTTP 200: `publicCatalog=ok`, `publicOrders=blocked`, `serverAdmin=ok`.
- Preview smoke: homepage 200, `/api/health` 200, `/api/admin` sem token 401 e `/api/orders` GET 405.
- CI Quality #283 success; `npm run check` e Playwright E2E concluídos.
- SQL read-only confirmou ausência de SELECT/INSERT/UPDATE/DELETE para `anon`/`authenticated` nas três tabelas de pedidos e privilégios operacionais para `service_role`.


### Pós-merge PR #96 — produção — 11/12/2026 (BRT)

- PR #96 merged por squash no commit `24dc0f450f5ccf9dc87d40e7ad72a15c6089d26f`.
- Vercel Production deployment `dpl_48Jy2DzphmPKiSvERj3behVcN7NR` READY e alias principal atualizado.
- `GET /api/ready` produção HTTP 200: catálogo público ok, pedidos bloqueados para anon e acesso administrativo backend ok.
- Smoke produção: homepage 200, health 200, admin sem token 401, orders GET 405.
- Nenhum pedido criado. Sem escrita no banco.


## Pós-merge PR #98 — 12/12/2026

- PR #98 merged por squash na main: `d9f138b2aee6ca468dc3d6559016a04ef718c272`.
- Quality #289 success: 108 testes unitários e 44 testes Playwright E2E; `npm run check` aprovado.
- Correções de carrinho/checkout, normalização de opcionais, validação da resposta RPC, resiliência da API administrativa e limites de consultas.
- Preview `dpl_Bqp5hfLAN3ALj9UqTLzELrahSHPY` READY e smoke aprovado.
- Check Vercel do merge falhou por limite de builds Hobby. Última Production observada está no commit `1c65b3947c835adc5d97bd6048d0431940272885`, não declarar PR #98 em produção.
- P2 segue parcial até os testes integrados de RPC/idempotência e admin autenticado.
- Nenhuma escrita no Supabase, pedido real, mudança comercial ou secret.

### Complemento P2 — validação read-only da RPC — 12/12/2026

Sete probes negativos da public.create_order(jsonb) foram executados e rejeitados com os códigos esperados: chave inválida, campos ausentes, método de pagamento inválido, carrinho vazio, zona inválida, quantidade fracionária e opções duplicadas. Contagens de pedidos mantidas em 1 order, 1 order_item, 0 order_item_options. Nenhuma escrita comercial foi realizada. Production /api/ready HTTP 200 confirmou catálogo público, bloqueio de pedidos para anon e acesso administrativo backend. Ainda faltam caminho válido/replay transacional e painel autenticado.

### P2 — caminho válido RPC e idempotência — 12/12/2026

Teste transacional válido de public.create_order(jsonb) executado duas vezes com a mesma chave: primeira resposta replay=false, segunda replay=true, mesmo orderId/orderNumber, snapshots de um item e totais coerentes. A transação foi revertida; chave não existe e contagens mantidas (1 order, 1 order_item, 0 order_item_options). Production smoke atual: homepage, health e ready 200; admin sem token 401; orders GET 405. PR #98 ainda não está comprovadamente publicada em Production por rate limit Hobby. Valores técnicos usados no teste não são preços comerciais.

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


## Preço único por produto — decisão vigente em 12/12/2026

- Cada produto mantém um único preço vigente em `products.price_cents` no Supabase.
- O painel `/admin` é o único fluxo de edição; o backend autenticado valida e grava centavos.
- Vitrine, sacola e checkout devem ler o preço atual do catálogo remoto. Não usar preços locais como contingência.
- Pedidos preservam snapshots históricos; não reescrever preços de pedidos existentes.
- Não implementar estados `provisional`, `approved`, `needs_review`, múltiplos preços, aprovação por status ou tabela de histórico comercial nesta etapa.
- A pesquisa local em `documentacao/PLANO-PRECOS-MERCADO-ADMIN-2026-12-12.md` é somente contextual. Não copiar referências de mercado para o banco sem decisão explícita da loja.
- PR #105 foi integrada no commit `7a8e96f`; Quality #332 passou. Deployment Production ainda pendente pelo limite diário da Vercel; conferir smoke test antes de declarar publicada.
- Checkout permanece desativado.


## Estado pós-PR #106 e gate pré-deploy — 12/12/2026

- `main` atual: `385cd7695b721e8272b73719a65c45f1157aa9c5` (PR #106).
- PR #105 merged em `7a8e96f2cf00cc587e064f09d9214d934deb5f02`; PR #106 merged em `385cd7695b721e8272b73719a65c45f1157aa9c5`; PR #104 encerrada como supersedida, conteúdo útil incorporado à #105.
- Quality #332 e #334 success; `npm run check` e Playwright E2E aprovados.
- Supabase somente leitura: 18 produtos, 0 preços nulos, 5 categorias. Nenhuma escrita/migration/dado comercial alterado.
- Vercel Production ainda no commit `6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7`; deployment do novo `main` bloqueado pela cota diária Hobby. Não declarar o código novo publicado.
- PATCH administrativo autenticado com token válido ainda não testado. Nenhum token foi lido ou exposto.
- Próximo gate obrigatório: integrar o registro operacional pré-deploy à main; depois revalidar cota, publicar o SHA atual quando permitido e executar smoke read-only. Não contornar limite, não promover Preview de SHA diferente, não criar pedidos e não ativar checkout.
- Regra permanente: atualizar `documentacao/REGISTRO-OPERACIONAL.md` em cada sessão, antes de avançar para nova fase, registrando ações, não-ações, evidências e bloqueios.
