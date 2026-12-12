# Próximos passos operacionais — Turquia Lanches

> Atualização vigente: 12/12/2026 (BRT), pós-merge PR #105. Este resumo substitui os status antigos abaixo; o histórico permanece preservado em `REGISTRO-OPERACIONAL.md`.

## Estado confirmado

| Área | Estado |
|---|---|
| GitHub main | `7a8e96f2cf00cc587e064f09d9214d934deb5f02` |
| PR #92, #94, #95, #96, #105 | Merged |
| PR #93 | Fechada sem merge, supersedida pela #95 |
| PR #104 | Fechada como supersedida; conteúdo incorporado à #105 |
| Supabase principal | `ACTIVE_HEALTHY`, PostgreSQL 17.12 |
| Migrations | 8/8 versões remotas correspondem aos arquivos locais |
| Tabelas | 8/8 presentes, RLS habilitado |
| Branch Supabase main | `FUNCTIONS_DEPLOYED`, preview `ACTIVE_HEALTHY` |
| Vercel Production | `READY`, mas ainda no commit `6a3ebee`; deployment do merge #105 bloqueado pelo limite diário Hobby |
| CI Quality #332 | Success, incluindo check e Playwright E2E |
| Runtime errors Vercel | Nenhum cluster retornado na janela de 24h |

## Execução imediata

A PR #105 está integrada à `main` no commit `7a8e96f2cf00cc587e064f09d9214d934deb5f02`. O catálogo usa somente o Supabase para produtos e preços, sem fallback comercial local, e atualiza a vitrine a cada 15 segundos, ao recuperar foco/visibilidade e após salvar no painel. Não houve migration nem alteração de dados. O deployment Vercel está pendente por limite diário do plano Hobby. Próximo passo: aguardar a liberação da cota, publicar o commit integrado e executar smoke test sem criar pedidos reais.

1. P1 readiness concluída em Preview: `/api/ready` 200, catálogo público ok, pedidos bloqueados para anon e relações administrativas ok. CI Quality #283 success.
2. Validar visualmente o catálogo remoto e o bloqueio do checkout em Preview, sem criar pedido real.
3. Preparar testes isolados de RPC/idempotência em ambiente descartável, sem tocar em pedidos comerciais.
4. Validar painel administrativo com token válido sem expor o token.
5. Registrar resultados e atualizar checklist.

## Pendências e bloqueios

- Default ACL de objetos futuros criados por `supabase_admin` permanece amplo. Requer intervenção administrativa suportada; a sessão atual não tem membership desse role.
- Preços do banco (R$ 14,12) são dados de teste, não publicar como preço comercial.
- Não há grupos/opções cadastrados no banco.
- Preços oficiais, produtos/opcionais, taxas/raios, horário, operação WhatsApp/pagamento e aceite de privacidade dependem de confirmação da loja.
- Nenhum pedido real deve ser criado sem autorização operacional específica.

## Evidências e documentos

- Plano canônico: `documentacao/PLANO-EXECUCAO-2026-12-11.md`
- Auditoria Supabase: `documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md`
- Reconciliação de migrations: `documentacao/RECONCILIACAO-MIGRATIONS-SUPABASE-2026-12-12.md`
- Contexto para agentes: `TURQUIA_AI_CONTEXT.md`
- Registro de execução: `documentacao/REGISTRO-OPERACIONAL.md`

Meta de custo adicional permanece R$ 0 / US$ 0. Não criar projetos/branches pagos, não alterar dados de produção e não executar reset, repair ou db push sem plano específico e autorização.


## Pós-merge PR #96 — produção

- PR #96 merged no commit `24dc0f4`.
- Deployment Production READY; `/api/ready` 200 com catálogo público ok, pedidos bloqueados para anon e admin backend ok.
- Smoke produção: homepage 200, health 200, admin 401 sem token e orders GET 405.
- CI da PR #96 Quality #284 passou com 44 testes E2E; CI push main #285 estava em andamento.


## Atualização pós-merge PR #98 — 12/12/2026

- PR #98 merged no commit `d9f138b`; Quality #289 success (108 testes unitários + 44 E2E).
- Preview da aplicação READY e smoke aprovado: homepage/health/ready 200, admin sem token 401, orders GET 405.
- Vercel Production não foi atualizado com a PR #98: check de deployment falhou por limite de builds do plano Hobby. Última Production observada: commit `1c65b39` (PR #97). Não fazer upgrade.
- Continuar P2 com testes integrados de checkout, RPC/idempotência e painel autenticado, sem criar pedidos comerciais.
- Não alterar migrations, pedidos, preços, dados comerciais ou secrets nesta etapa.

## Resultado adicional de integração — 12/12/2026

- Sete cenários inválidos da RPC create_order(jsonb) rejeitados com os códigos esperados; nenhuma linha foi criada.
- Contagens preservadas: 1 pedido, 1 item de pedido, 0 snapshots de opcionais.
- Production /api/ready 200 com catálogo público ok, pedidos bloqueados para anon e admin backend ok.
- Pendentes: caminho válido da RPC e replay/idempotência em transação descartável comprovadamente revertida; painel com token válido; confirmação comercial da loja.

## Validação RPC transacional — 12/12/2026

- Caminho válido e replay testados na mesma transação; primeira chamada replay=false, segunda replay=true, mesmo identificador e total.
- ROLLBACK confirmado: chave do teste inexistente e contagens comerciais inalteradas (1 pedido, 1 item, 0 opções).
- Production smoke: homepage/health/ready 200, admin sem token 401, orders GET 405.
- PR #98 ainda não está comprovadamente em Production devido ao limite de builds Hobby; não confundir readiness da versão publicada com deploy do último merge.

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
