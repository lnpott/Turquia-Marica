# TURQUIA_AI_CONTEXT.md — Contexto canônico para agentes de IA

> **Leitura obrigatória antes de qualquer trabalho neste repositório.**
> Última consolidação operacional: 11/12/2026 (BRT), pós-merge PR #96.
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
| Vercel Production | `READY`, commit `2d47bb7` | Homepage publicada |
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

A configuração efetiva da Data API será validada por chamadas reais em `/api/ready` (cliente público para catálogo e service role para relações administrativas). O conector atual não oferece operação de Management API para editar as configurações do projeto; se o probe indicar Data API desabilitada ou schema `public` não exposto, a correção deverá ser feita pelo Dashboard do Supabase. Não executar alterações SQL de permissão por tentativa.

## Atualização de execução — 11/12/2026 (BRT)

Atualização operacional: PR #92, #94 e #95 merged; PR #93 encerrada como supersedida. Supabase principal ACTIVE_HEALTHY; oito tabelas com RLS e ledger local/remoto alinhado. Branch Supabase main em FUNCTIONS_DEPLOYED, preview ACTIVE_HEALTHY. Vercel Production READY no commit 2d47bb7. CI Quality #280 success; runtime errors sem clusters na janela consultada. Readiness da Data API ainda será testada pela nova rota /api/ready na branch de validação.

- PR #92, #94 e #95 merged; PR #93 encerrada como supersedida.
- Migration ledger remoto e diretório `supabase/migrations` contêm as mesmas oito versões. Nenhuma migration foi executada nesta sessão.
- Branch Supabase `main` está em `FUNCTIONS_DEPLOYED`, com `preview_project_status=ACTIVE_HEALTHY`.
- Vercel Production está `READY` no commit `2d47bb7`; as quatro variáveis essenciais de produção constam configuradas. Valores não foram descriptografados.
- A branch `fix/supabase-readiness-check-2026-12-11` implementa `/api/ready` e testes unitários read-only. A validação CI/Preview ainda é gate antes do merge.
- Não foi criado pedido, nem alterado preço, catálogo, pedido histórico, segredo ou dado comercial.
- Preços comerciais, grupos/opções e aceite operacional seguem pendentes da loja.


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
