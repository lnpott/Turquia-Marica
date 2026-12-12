# Plano de execução e recuperação — Turquia Lanches

**Data-base:** 12/12/2026 (BRT)  
**Repositório:** `lnpott/Turquia-Marica`  
**Branch-base auditada:** `main`, commit `5bc841f2b0227e3ca8cfae0fb9bd26c10e5db51b`  
**Estado:** P0 e P1 concluídos; Production em `dpl_ECJRaCDAebB6fHJVs5HAjrCEfBfq` (`6a3ebee`, anterior a `5bc841f`); novo deploy bloqueado por cota Hobby (`api-deployments-free-per-day`); P2 funcional parcial; P3 aguardando loja.  
**Orçamento-alvo:** R$ 0 / US$ 0 adicionais. Não contratar serviços, criar recursos pagos ou mudar de plano sem autorização.

> Este é o plano operacional canônico. O histórico cronológico completo fica em `documentacao/REGISTRO-OPERACIONAL.md` e a próxima ação imediata em `documentacao/PROXIMOS-PASSOS.md`.

## 1. Resumo executivo (auditado em 12/12/2026)

| Área | Estado real observado | Classificação |
|---|---|---|
| GitHub / `main` | Commit `5bc841f`; CI `Quality` #48938828755 `success` | CONCLUÍDO |
| PR #108 | Aberta (`docs/register-deploy-block-2026-12-12`), preserva registro de bloqueio | EM ANDAMENTO |
| Supabase (`turquia-lanches`) | `ACTIVE_HEALTHY`, PostgreSQL `17.12.0.000`, `linked: true`, 10 migrations alinhadas | CONCLUÍDO (risco residual: default ACL `supabase_admin`) |
| RPC `create_order(jsonb)` | Sem `EXECUTE` para `anon`, `authenticated` e `service_role` (kill switch `20261212025015` ativo); `service_role` sem `INSERT` direto em pedidos | BLOQUEADO INTENCIONALMENTE |
| Vercel Production | `dpl_ECJRaCDAebB6fHJVs5HAjrCEfBfq` (`Ready`, commit `6a3ebee`). Novo deploy de `f63a711`/`5bc841f` bloqueado por HTTP 402 (`api-deployments-free-per-day`) | BLOQUEADO (cota 24h) |
| Smoke Production (`turquia-marica.vercel.app`) | `/` 200, `/api/health` 200, `/api/ready` 200 (`checkoutEnabled: false`, `publicCatalog: ok`, `publicOrders: blocked`, `serverAdmin: ok`), `/api/admin` sem token 401, `/api/orders` GET 405 | VALIDADO EM PRODUÇÃO (versão `6a3ebee`) |
| Preços e catálogo | `public.products.price_cents` é a única fonte oficial; `/admin` é o único canal autorizado; sem fallback local comercial; valores atuais (R$ 14,12) são de teste | A VALIDAR (P2/P3) |
| Checkout | Desativado (`VITE_CHECKOUT_ENABLED=false`, `CHECKOUT_ENABLED=false` + kill switch no banco) | BLOQUEADO INTENCIONALMENTE |

## 2. Contradições resolvidas na auditoria (12/12/2026)

1. **RPC `create_order(jsonb)`:** documentos antigos citavam `EXECUTE` para `service_role`. As migrations `20261212025015` e `20261212025308` revogaram `EXECUTE` da RPC e `INSERT` direto de `service_role` nas tabelas de pedidos até aprovação comercial explícita.
2. **Versão publicada vs `main`:** `dpl_ECJRaCDAebB6fHJVs5HAjrCEfBfq` (`Ready`) corresponde a `6a3ebee`, não a `5bc841f`. Novos deploys estão bloqueados por `api-deployments-free-per-day`.
3. **Regra única de preços:** `public.products.price_cents` no Supabase é a única fonte oficial; `/admin` é o único local autorizado a alterar preços; alterações futuras serão feitas pelo `/admin` após validação funcional ponta a ponta (P2).

## 2. O que já está implementado

Com base no código e no histórico de PRs consultados:

- Site React/Vite publicado na Vercel.
- Leitura do catálogo remoto e contingência local explicitamente provisória.
- Sacola e checkout com bloqueio quando o catálogo/preço remoto não está confirmado.
- Endpoint server-side de pedidos e RPC transacional `create_order(jsonb)`.
- Idempotência e snapshots de itens/opcionais no pedido.
- Painel administrativo `/admin` protegido por `ADMIN_TOKEN`.
- Fluxo de leitura de pedidos e operações administrativas via backend.
- Hardening versionado em migration, incluindo revogação de privilégios públicos de escrita, restrição de leitura às tabelas de catálogo, proteção de funções e search_path.
- CI e E2E já passaram em PRs anteriores, incluindo as correções GROK-03.

Esses itens representam implementação no código e evidências históricas. Precisam de smoke integrado atual após a reativação do Supabase. Não classificar como operação comercial pronta.

## 3. Plano de execução por prioridade

### P0 — Recuperar e revalidar o Supabase

**Estado:** auditoria e reconciliação do migration ledger concluídas; risco administrativo residual documentado.

1. Projeto principal confirmado `ACTIVE_HEALTHY`, PostgreSQL 17.12.
2. Oito tabelas esperadas presentes, todas com RLS habilitado.
3. Oito versões do histórico remoto correspondem exatamente aos oito arquivos em `supabase/migrations` após merge da PR #94.
4. Branch Supabase `main` agora reporta `FUNCTIONS_DEPLOYED` e preview `ACTIVE_HEALTHY`; não executar reset, rebase ou merge automático.
5. Grants/RLS confirmados: cliente anônimo lê apenas catálogo/entrega; tabelas de pedidos não concedem acesso direto a `anon`/`authenticated`; `create_order(jsonb)` só executável por `service_role`.
6. Default ACL de `supabase_admin` continua amplo para objetos futuros. A sessão disponível não tem membership administrativo. Solicitar correção pela via administrativa suportada; não tentar elevação.

**Aceite P0:** ledger local/remoto alinhado, projeto ativo, schema/RLS/grants/funções verificados e risco residual explicitamente controlado.

### P1 — Corrigir e concluir a PR #92 (Data API)

**Estado:** PR #92 merged; readiness validada em Preview pela PR #96. A PR #96 merged no commit `24dc0f4`; deployment Production READY e readiness HTTP 200 confirmada.

1. A configuração funcional contempla as oito tabelas: catálogo/entrega (`categories`, `products`, `product_option_groups`, `product_options`, `delivery_zones`) e administração backend-only (`orders`, `order_items`, `order_item_options`).
2. A RPC necessária é `create_order(jsonb)`; `handle_updated_at()` é função de trigger e não deve ser usada como endpoint.
3. Exposição de schema, GRANTs e RLS são controles distintos. A Data API só deve permitir ao cliente público ler o catálogo/entrega; tabelas de pedidos permanecem sem grants/policies públicos.
4. A branch atual adiciona `/api/ready`, que consulta as relações necessárias com `anon` e `service_role`, usando `limit(0)` para validar o schema sem ler linhas nem alterar dados.
5. Validar Preview e CI antes de merge. Se o probe público falhar, verificar Data API enabled/schema e GRANTs mínimos no Dashboard/SQL Editor; não conceder privilégios a pedidos para corrigir o catálogo.
6. Manter auto-exposure de novos objetos sob controle e auditar default ACL após mudanças administrativas.

**Aceite P1:** atingido em Preview: `/api/ready` 200 com catálogo público ok, pedidos bloqueados para anon e relações administrativas backend-only ok. SQL read-only confirmou grants ausentes para anon/authenticated nas três tabelas de pedidos.

### P2 — Validar a integração ponta a ponta

**Estado:** CI Quality #283 da PR #96 passou (`npm run check` e Playwright E2E); smoke de readiness passou no Preview. Testes integrados completos de checkout/RPC/admin ainda pendentes.

1. Confirmar catálogo remoto, categorias, produtos, grupos/opções e zonas pela interface.
2. Confirmar que o checkout bloqueia envio quando catálogo/preços remotos não estão confirmados.
3. Testar cálculo de preços no servidor e adulteração de valores no payload.
4. Testar seleção/limites de opcionais, snapshots e pedidos antigos sem opcionais.
5. Testar idempotência/replay sem duplicação.
6. Testar painel administrativo com token válido, leitura de pedidos e PATCH de status/preço, com autorização operacional.
7. Testar indisponibilidade/timeout sem falsa confirmação.
8. Usar `/api/ready` como readiness de Data API, mantendo `/api/health` como liveness.
9. Não criar pedido real nesta etapa sem autorização operacional específica.

**Aceite P2:** CI verde, readiness real aprovada e testes integrados de checkout/RPC/admin sem gravar pedidos comerciais.

### P3 — Confirmar os dados comerciais e operacionais

**Estado:** depende da loja.

- Catálogo: nomes, categorias, descrições, fotos e preços oficiais.
- Opcionais: grupos, escolhas, limites e acréscimos reais; não cadastrar itens fictícios.
- Entrega: bairros/raio, taxa, pedido mínimo, endereço e regra real de validação geográfica.
- WhatsApp: confirmar o número de destino e realizar teste operacional controlado.
- Pagamento: confirmar modalidades efetivamente aceitas na entrega; não habilitar gateway online.
- Horários: preservar a decisão registrada de aceitar pedidos a qualquer hora, com confirmação posterior da loja, salvo nova decisão explícita.
- Privacidade: informar finalidade, acesso, retenção e descarte dos dados pessoais.
- Responsável pela operação: definir quem monitora pedidos e atualiza o catálogo.

Não publicar os preços históricos de teste (R$ 14,12) nem transformar dados de seed em preços oficiais. Não reescrever pedidos/snapshots históricos.

**Aceite P3:** confirmação explícita da loja e registro das fontes/data no documento de decisões.

### P4 — Consolidar documentação e rastreabilidade

**Estado:** esta atualização documental inicia a consolidação.

1. Manter este plano como fonte canônica de execução.
2. Atualizar `GUIA.md` com o estado observado e distinguir evidência histórica de estado atual.
3. Atualizar `ROADMAP.md` sem marcar fases como concluídas por mera existência de código.
4. Atualizar `TURQUIA_AI_CONTEXT.md` para handoff obrigatório de agentes.
5. Atualizar próximos passos, checklist de lançamento e registro operacional.
6. Preservar decisões comerciais confirmadas, mas separar o que é decisão histórica do que ainda exige confirmação atual da loja.
7. Em cada sessão, registrar o que foi feito, o que não foi feito, evidência, commit/PR e pendências.

**Aceite P4:** documentos sem status contraditórios na seção vigente; registros antigos claramente identificados como históricos.

### P5 — Lançamento controlado

**Estado:** bloqueado até P0–P4.

1. Executar `npm run check`, `npm run test:e2e`, auditoria de vazamento de demo e build.
2. Validar mobile e desktop, acessibilidade, teclado, console e overflow.
3. Validar Vercel Production, variáveis protegidas e endpoints.
4. Confirmar que os dados comerciais publicados foram aprovados pela loja.
5. Executar operação piloto com autorização da loja.
6. Confirmar pedido no banco e no painel; conferir snapshots e total.
7. Confirmar rotina de suporte, rollback e responsáveis.
8. Obter aceite formal da loja e assinar checklist.

**Aceite P5:** todos os bloqueios críticos resolvidos, evidências anexadas e aceite operacional explícito.

## 4. Dependências e ordem

```text
P0 Reativar e auditar Supabase
  └─ P1 Corrigir PR #92 / Data API
       └─ P2 Testes integrados app + banco
            ├─ P3 Confirmar dados e operação com a loja
            └─ P4 Consolidar evidências/documentação
                 └─ P5 Piloto e lançamento controlado
```

P3 pode avançar em paralelo como coleta de confirmação comercial, mas não autoriza publicação enquanto P0–P2 estiverem bloqueados.

## 5. Salvaguardas obrigatórias

- Não criar um novo projeto Supabase para substituir o existente.
- Não fazer reset, drop, truncate, migration repair ou `db push` sem diagnóstico, plano de rollback e autorização específica.
- Não executar seed antes de comprovar que não sobrescreve preços administrados.
- Não alterar preços de teste, dados comerciais ou pedidos históricos.
- Não criar pedidos reais sem autorização operacional.
- Não expor `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_TOKEN` ou outras credenciais.
- Não habilitar acesso público às tabelas de pedidos.
- Não remover RLS ou policies para “fazer funcionar”.
- Não contratar recursos pagos; objetivo permanece custo adicional zero.
- Não confundir deployment READY, health 200 ou CI verde com integração completa.
- Toda mudança técnica deve ocorrer em branch/PR, com revisão, testes e evidência.

## 6. Registro de execução

| Etapa | Estado inicial em 11/12/2026 | Evidência exigida para concluir |
|---|---|---|
| P0 Supabase | Concluída no Git e auditada; ACL residual documentada | Ledger alinhado + projeto ativo + RLS/grants verificados |
| P1 Data API / PR #92 | PR merged; probe runtime em validação | `/api/ready` 200 em Preview e pedidos sem acesso público |
| P2 Integração | Parcial | Testes integrados Supabase, checkout, admin e idempotência |
| P3 Dados comerciais | Aguardando loja | Confirmação documentada |
| P4 Documentação | Em atualização | Guias sincronizados e sem contradição vigente |
| P5 Lançamento | Bloqueado | Checklist assinado + piloto autorizado |

**Estado desta atualização:** somente documentação foi planejada para ser alterada nesta branch. Nenhuma alteração no Supabase, Vercel, secrets, preços, pedidos ou aplicação está autorizada por este documento.


---

## 10. Atualização de execução P0 — 12/12/2026

A auditoria read-only inicial está registrada em [AUDITORIA-SUPABASE-P0-2026-12-12.md](AUDITORIA-SUPABASE-P0-2026-12-12.md).

**Concluído nesta sessão:**
- Supabase confirmado como `ACTIVE_HEALTHY`; não foi necessária restauração.
- Oito tabelas esperadas presentes, todas com RLS habilitado.
- Contagens confirmadas: 5 categorias, 18 produtos, 3 zonas, 1 pedido, 1 item; tabelas de opcionais vazias.
- Grants efetivos: clientes podem ler somente catálogo/zonas publicados; sem acesso direto às tabelas de pedidos; sem escrita pública no catálogo.
- `create_order(jsonb)` só executável por `service_role`, SECURITY DEFINER com search_path vazio.
- Advisors sem findings warning/critical.

**Bloqueios P0 identificados:**
1. Migration ledger remoto diverge dos nomes/timestamps/arquivos versionados. Há migrations remotas sem arquivo e arquivos locais ausentes do ledger. Não executar `db push`, `migration repair`, reset ou reaplicação.
2. Default ACL de `supabase_admin` em `public` concede privilégios amplos a `anon` e `authenticated` para objetos futuros. A sessão atual `postgres` não é membro de `supabase_admin`; correção exige via administrativa autorizada.
3. Branch Supabase listada como `main` retorna `MIGRATIONS_FAILED`, embora `preview_project_status` esteja `ACTIVE_HEALTHY`; causa ainda não identificada.
4. Configuração efetiva de exposição Data API ainda precisa ser confirmada.

**Estado:** P0 em andamento, não concluído. Nenhuma escrita foi feita no banco. A próxima ação é reconciliar a sequência de migrations e investigar a branch, preservando o ledger e os dados.


## Atualização operacional — 12/12/2026

- Supabase produção confirmado `ACTIVE_HEALTHY`, PostgreSQL 17.12; 8 tabelas com RLS e dados preservados.
- PR #92 merged com allowlist correta para as oito tabelas e RPC `create_order(jsonb)`. Ainda falta o proprietário salvar os toggles no Dashboard.
- PR #94 merged (`dbd72e4`), alinhando o histórico local às oito migrations remotas; nenhum SQL foi executado.
- Vercel Production redeploy do commit `ce846fc` ficou READY; `/api/health` 200. Isso não prova readiness do Supabase/Data API.
- A branch Supabase `main` avançou para `FUNCTIONS_DEPLOYED`, com preview `ACTIVE_HEALTHY`; aguardar estado final e investigar se permanecer travada, sem reset ou rebase cego.
- O catálogo segue sem aceite comercial: preço teste e nenhum grupo/opção configurado. Não criar pedidos reais nem publicar valores sem confirmação da loja.


## Atualização de execução — 11/12/2026 (BRT)

- PR #92 merged (`ce846fc`), PR #94 merged (`dbd72e4`) e PR #95 merged (`2d47bb7`). PR #93 fechada sem merge por supersedência.
- Supabase principal `ACTIVE_HEALTHY`; oito tabelas com RLS; ledger remoto alinhado aos oito arquivos de migration em `main`.
- Branch Supabase `main`: `FUNCTIONS_DEPLOYED`, preview `ACTIVE_HEALTHY`.
- Vercel Production `READY` no commit `2d47bb7`; CI Quality #280 success, incluindo `npm run check` e Playwright E2E.
- Readiness check read-only `/api/ready` e testes unitários foram adicionados na branch `fix/supabase-readiness-check-2026-12-11`; aguardar CI e Preview antes do merge.
- O conector não oferece operação para alterar toggles de Data API no Dashboard. A validação efetiva será feita por requisições reais via clientes `anon` e `service_role`, sem inferir sucesso apenas de config local.
- Default ACL interno de `supabase_admin` permanece como risco residual; sem elevação de privilégios.
- Nenhum dado comercial, preço, pedido, migration remota ou secret foi alterado.


## Resultado de validação P1/P2 — 11/12/2026 (BRT)

- PR #96 Preview deployment READY: `dpl_C3GKfbwDFB9oFdCaumgUU4yAuMwQ`, commit `8582134`.
- `GET /api/ready` retornou HTTP 200 com `publicCatalog=ok`, `publicOrders=blocked` e `serverAdmin=ok`.
- Smoke no Preview: homepage 200, health 200, admin sem token 401, orders GET 405.
- CI Quality #283 success; `npm run check` e Playwright E2E passaram.
- SQL read-only confirmou que anon/authenticated não possuem SELECT/INSERT/UPDATE/DELETE nas tabelas de pedidos; service_role mantém acesso operacional.
- P1 readiness validada. P2 segue parcial até testes de checkout, RPC/idempotência e painel com token válido. Nenhum pedido foi criado.


## Pós-merge e validação em produção — 11/12/2026 (BRT)

- PR #96 merged por squash no commit `24dc0f450f5ccf9dc87d40e7ad72a15c6089d26f`.
- Vercel Production deployment `dpl_48Jy2DzphmPKiSvERj3behVcN7NR` READY.
- `GET /api/ready` produção 200: `publicCatalog=ok`, `publicOrders=blocked`, `serverAdmin=ok`.
- Smoke produção: homepage 200, health 200, admin sem token 401 e orders GET 405.
- CI Quality #284 da PR #96 passou; `npm run check` e Playwright E2E concluídos (44 testes passaram).
- CI de push da main #285 estava em execução no momento deste registro.
- Nenhuma escrita SQL/migration, pedido ou alteração comercial foi feita.


## Pós-merge PR #98 — endurecimento de checkout e APIs — 12/12/2026

- PR #98 merged por squash na `main`: commit `d9f138b2aee6ca468dc3d6559016a04ef718c272`.
- CI Quality #289: success. `npm run check` aprovado; 108 testes unitários e 44 testes Playwright E2E passaram.
- Implementado: validação de limites min/max dos grupos de opcionais no orçamento do carrinho; normalização/rejeição de IDs duplicados; descarte de linhas inválidas do localStorage; validação de payload e da resposta da RPC; tratamento mais seguro de falhas administrativas; limites de volume nas consultas administrativas.
- Preview Vercel `dpl_Bqp5hfLAN3ALj9UqTLzELrahSHPY` READY, commit `898cfd7`. Smoke: homepage 200, `/api/health` 200, `/api/ready` 200, `/api/admin` sem token 401 e `/api/orders` GET 405.
- O último commit da PR antes do merge acrescentou apenas ajuste de fixture de teste; o código de aplicação validado no Preview é o mesmo.
- Check Vercel para o merge da PR #98 falhou por limite de builds do plano Hobby (`upgradeToPro=build-rate-limit`). Não fazer upgrade. A última Production deployment observada é a PR #97, commit `1c65b3947c835adc5d97bd6048d0431940272885`; não há evidência de que o código da PR #98 esteja publicado em Production.
- Nenhuma migration/SQL aplicada; nenhum pedido criado/alterado; nenhum preço, dado comercial ou secret alterado.

**Estado P2:** endurecimento do código e CI concluídos; integração funcional em produção ainda não concluída. Próximo: recuperar a capacidade de deployment sem custo (aguardar janela de quota/usar deployment já pronto somente se elegível), confirmar Preview/Production e executar testes integrados de checkout/RPC/idempotência/admin autenticado sem gravar pedido comercial.

### Complemento de validação integrada read-only — 12/12/2026

- Supabase create_order(jsonb) foi exercitada com casos negativos controlados dentro de bloco PL/pgSQL: chave de idempotência inválida, campos obrigatórios ausentes, método de pagamento inválido, carrinho vazio, zona inválida, quantidade fracionária e opcionais duplicados.
- Cada chamada foi obrigada a retornar o SQLSTATE/código de validação esperado. O bloco terminou sem exceções de teste.
- Contagens antes/depois permanecem iguais: orders 1, order_items 1, order_item_options 0. Nenhum pedido foi inserido.
- /api/ready em Production respondeu HTTP 200: catálogo público ok, pedidos bloqueados para anon e relações administrativas ok.
- Limite: ainda não foi exercitado o caminho de sucesso da RPC nem o replay/idempotência com uma ordem transacional válida, porque isso exige criar uma linha de pedido ou uma estratégia isolada com rollback comprovado. Admin autenticado também não foi testado.

### Caminho válido da RPC e idempotência com rollback comprovado — 12/12/2026

- Executada chamada válida a public.create_order(jsonb) dentro de transação explícita BEGIN/ROLLBACK, usando produto ativo existente e zona ativa; dados de cliente foram marcadores de teste, sem finalidade de entrega.
- Primeira chamada retornou replay=false; segunda chamada com a mesma idempotencyKey retornou replay=true.
- Ambas retornaram o mesmo orderId e orderNumber, total coerente (subtotal + taxa) e um item no snapshot.
- Resultado observado: subtotal 1412 centavos, taxa 500, total 1912. Esses valores são dados atuais de teste, não preços comerciais aprovados.
- Após ROLLBACK, a chave de teste não existe e contagens permanecem orders=1, order_items=1, order_item_options=0.
- Smoke Production: homepage 200, /api/health 200, /api/ready 200, /api/admin sem token 401, /api/orders GET 405 com Allow: POST.
- Limite: o deployment de produção ainda corresponde à PR #97; a PR #98 está merged, mas o check de deploy falhou por rate limit Hobby. O smoke confirma o serviço publicado atualmente, não o código da PR #98.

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

## Verificação operacional e prioridade funcional — 12/12/2026 (02:55 BRT)

- **Prioridade registrada:** deixar toda a plataforma funcional ponta a ponta (Production atualizado + P2 concluído) antes de ajustar os preços comerciais, que serão atualizados posteriormente pelo painel `/admin`.
- **Acessos confirmados:** Supabase CLI (`turquia-lanches`, `sxpsewnfgpkppqivzvcc`, `ACTIVE_HEALTHY`, Postgres `17.12.0.000`, `linked: true`), Vercel CLI (`lnpotts-projects/turquia-marica`) e GitHub CLI (`lnpott/Turquia-Marica`).
- **Deploy Production na Vercel:** tentativa de `vercel --prod --yes` a partir de `f63a711` bloqueada por cota diária do plano gratuito (`api-deployments-free-per-day`, limite de 100/dia — aguardar janela de 24h).
- **Smoke Production atual (`https://turquia-marica.vercel.app`):**
  - `/api/health` -> `200` (`{"status":"ok","service":"turquia-lanches"}`);
  - `/api/ready` -> `200` (`checkoutEnabled: false`, `publicCatalog: ok`, `publicOrders: blocked`, `serverAdmin: ok`);
  - `/api/admin` sem token -> `401`;
  - `/api/orders` GET -> `405`.

---

## 7. Matriz de execução rastreável (P0–P5)

Estados válidos: `PENDENTE`, `EM ANDAMENTO`, `BLOQUEADO`, `CONCLUÍDO`, `A VALIDAR`.

| ID | Fase | Prioridade | Descrição | Estado | Dependência | Critério de aceite | Evidência | Responsável |
|---|---|---|---|---|---|---|---|---|
| P0-01 | P0 | Crítica | Reconciliar 10 migrations locais/remotas | CONCLUÍDO | — | 10/10 migrations alinhadas no ledger | `AUDITORIA-SUPABASE-P0-2026-12-12.md` | Tech / DB |
| P0-02 | P0 | Crítica | Revogar escrita pública e `TRUNCATE` | CONCLUÍDO | P0-01 | `anon`/`authenticated` só leem catálogo/zonas | `20261212013105` | Tech / DB |
| P0-03 | P0 | Crítica | Kill switch de pedidos no banco | CONCLUÍDO | P0-01 | `create_order` sem `EXECUTE` e `service_role` sem `INSERT` direto | `20261212025015` / `20261212025308` | Tech / DB |
| P0-04 | P0 | Alta | Corrigir default ACL de `supabase_admin` | BLOQUEADO | P0-01 | Default privileges restritos por via administrativa | Pendente acesso administrativo | Admin Supabase |
| P1-01 | P1 | Crítica | CI `Quality` verde na `main` | CONCLUÍDO | — | `npm run check` e Playwright E2E `success` | Run `#48938828755` (`5bc841f`) | CI / GitHub |
| P1-02 | P1 | Crítica | Readiness (`/api/ready`) e liveness (`/api/health`) | CONCLUÍDO | P0-02 | `/api/health` 200 e `/api/ready` 200 | Smoke `12/12/2026` | Backend |
| P1-03 | P1 | Crítica | Publicar `main` atual em Production Vercel | BLOQUEADO | P1-01 | Deployment `READY` no SHA atual da `main` | HTTP 402 `api-deployments-free-per-day` | Ops / Vercel |
| P2-01 | P2 | Crítica | Validar catálogo remoto sem fallback comercial | A VALIDAR | P1-03 | Preços vêm exclusivamente de `products.price_cents` | Pendente smoke pós-deploy | QA / Tech |
| P2-02 | P2 | Crítica | Validar `/admin` (sem token, inválido, válido, PATCH preço) | A VALIDAR | P1-03 | `401` sem/inválido; `200` com token válido e persistência no banco | `/api/admin` 401 validado; PATCH pendente | QA / Tech |
| P2-03 | P2 | Alta | Validar `POST /api/orders`, recálculo e idempotência | A VALIDAR | P0-03, P1-03 | Payload adulterado ignorado; replay idempotente sem duplicação | RPC validada via `BEGIN/ROLLBACK` em 12/12 | QA / Tech |
| P3-01 | P3 | Crítica | Confirmar preços oficiais e atualizar via `/admin` | BLOQUEADO | P2-02 | Preços oficiais aprovados pela loja e gravados via `/admin` | Aguardando loja (atual: R$ 14,12 teste) | Loja / Admin |
| P3-02 | P3 | Alta | Confirmar opcionais, entrega/taxas, horários, WhatsApp e pagamento | BLOQUEADO | — | Decisões D1–D10 registradas em `DECISOES-PENDENTES.md` | Pendente confirmação humana | Loja |
| P4-01 | P4 | Alta | Consolidar documentação e rastreabilidade | CONCLUÍDO | — | Documentos alinhados sem contradições vigentes | Branch `docs/audit-restructure-plan-2026-12-12` | Tech / Docs |
| P5-01 | P5 | Crítica | Piloto controlado e habilitação do checkout | BLOQUEADO | P0–P4 | Checklist assinado, kill switches liberados com aprovação | `CHECKLIST-LANCAMENTO.md` | Loja + Tech |

## 8. Testes obrigatórios (critérios de validação)

- **Catálogo e sincronização:** (1) carregar catálogo do Supabase; (2) exibir preço remoto; (3) alterar preço pelo `/admin`; (4) confirmar persistência; (5) atualizar catálogo em sessão aberta; (6) atualizar carrinho existente; (7) impedir finalização com preço divergente; (8) tratar indisponibilidade do Supabase; (9) garantir ausência de fallback comercial local.
- **Painel `/admin`:** (1) acesso sem token → `401`; (2) token inválido → `401`; (3) token válido → `200`; (4) leitura de produtos; (5) `PATCH` de preço (em ambiente/dados controlados); (6) persistência no Supabase; (7) atualização no frontend; (8) falhas de autorização; (9) falhas de gravação; (10) proteção contra escrita direta pelo cliente.
- **Pedidos e RPC:** (1) validação de payload; (2) rejeição de dados inválidos; (3) execução autorizada; (4) replay idempotente; (5) requisições concorrentes; (6) snapshot de preço; (7) integridade dos itens; (8) rejeição de acesso não autorizado; (9) ausência de duplicação; (10) ausência de alterações indevidas.
- **Produção (separado de Local/Preview):** homepage (`200`), `/api/health` (`200`), `/api/ready` (`200`), catálogo remoto, `/admin` sem token (`401`), `/api/orders` GET (`405`), kill switches (`checkoutEnabled: false`).

## 9. Segurança, observabilidade e recuperação

- **Banco:** RLS ativo nas 8 tabelas; `anon`/`authenticated` sem escrita/TRUNCATE; `create_order(jsonb)` `SECURITY DEFINER` com `search_path=public` e kill switch ativo; `handle_updated_at()` com `search_path` fixado.
- **Aplicação e logs:** validação de entrada no servidor, `ADMIN_TOKEN` e `SUPABASE_SERVICE_ROLE_KEY` apenas server-side, logs sem segredos, monitoramento de erros HTTP/Supabase.
- **Recuperação e rollback:** rollback de aplicação via redeploy/promoção de deployment `READY` anterior na Vercel; rollback de migrations via migration reversiva versionada (nunca `reset`/`drop` em produção). Nenhum procedimento de restauração é declarado testado sem evidência executada.

 
## Atualização de status consolidada — 12/12/2026 (BRT)

Esta seção é a referência mais recente e prevalece sobre os status históricos anteriores deste plano quando houver divergência.

- GitHub `main`: `ca475dd9971b8e14cf24282cf503dab50b532082`; Quality #347 success; PR #105 integrada, PR #104 supersedida.
- Supabase: `ACTIVE_HEALTHY`; 18 produtos, 5 categorias, 3 zonas e 1 pedido histórico preservados.
- Preço: `products.price_cents` é a fonte única; painel `/admin` é o único canal de edição; polling de 15 segundos + evento do painel atualiza a vitrine. Não criar estados ou tabelas de preço paralelos.
- Pesquisa de concorrentes permanece contextual; valores de R$ 14,12 são dados de teste e não devem ser publicados como preços comerciais.
- Vercel Production: `dpl_Frf1341tNxJBaqfoJTbPD8WBjh3a` READY no commit `ca475dd`; Node `22.x` configurado. Região `gru1` foi enviada na configuração do projeto, mas ainda não foi confirmada no deployment observado.
- Pendência funcional: não houve PATCH autenticado controlado nem validação visual ponta a ponta do painel/vitrine nesta auditoria.
- Dados comerciais (preços, opcionais, taxas, zonas, horários e operação) dependem da loja.
- Default ACL de `supabase_admin` permanece risco residual sem correção por falta de membership administrativo.
- Checkout continua desativado. Não criar pedido de teste/real, não alterar dados comerciais e não fazer upgrade.

**Próxima ordem de execução:** validar painel autenticado e PATCH controlado; comprovar persistência e sincronização; obter aceite comercial; revisar ACL pela via administrativa suportada; verificar configuração efetiva de região em deployment permitido. Evidências e limites estão detalhados em `STATUS-OPERACIONAL-2026-12-12.md`.


 
## Auditoria complementar — estado real após migration de reativação — 12/12/2026

Esta atualização prevalece sobre os estados históricos anteriores em caso de divergência.

- Supabase está ACTIVE_HEALTHY, com 11 migrations, 18 produtos, 5 categorias, 3 zonas e 1 pedido.
- create_order(jsonb) voltou a conceder EXECUTE apenas a service_role pela migration 20261212063819_enable_order_creation_rpc. A função permanece SECURITY DEFINER e search_path vazio. Anon/authenticated não têm EXECUTE nem grants nas tabelas de pedidos.
- service_role tem SELECT/UPDATE/DELETE/TRUNCATE nas tabelas de pedidos, sem INSERT direto. Avaliar menor privilégio.
- Default ACL de supabase_admin permanece amplo para objetos futuros em public; sem membership administrativo, não alterar por bypass.
- Production Vercel mantém VITE_CHECKOUT_ENABLED=false e CHECKOUT_ENABLED=false; deployment dpl_Frf1341tNxJBaqfoJTbPD8WBjh3a READY no commit ca475dd, região iad1.
- Preview está com ambos os gates de checkout true, possui credenciais Supabase no ambiente e deployment da PR #111 READY em gru1. O destino do banco Preview não foi verificado: bloquear testes que criem pedidos até confirmar isolamento.
- PR #111 check Vercel success; revisão Codex encontrou finding P2 de handoff desatualizado, endereçado pela atualização de TURQUIA_AI_CONTEXT.md nesta branch.
- Advisors: Health vazio; Security somente INFO para tabelas de pedidos com RLS sem policy; Performance cinco índices não utilizados (INFO).
- Sem alteração de dados, preço, pedido, migration, secret ou variável nesta auditoria.

Gate P1: isolar e verificar o Supabase de Preview e corrigir default ACL pela via administrativa suportada. P2: menor privilégio service_role e validação autenticada do painel. P3: aceite comercial. Checkout Production continua bloqueado.
