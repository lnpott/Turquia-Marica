# TURQUIA_AI_CONTEXT.md — Contexto canônico para agentes de IA

> **Leitura obrigatória antes de qualquer trabalho neste repositório.**
> Última consolidação operacional: 12/12/2026 (BRT).
> Fonte operacional vigente: [Plano de execução e recuperação](documentacao/PLANO-EXECUCAO-2026-12-11.md).

## Identidade e objetivo

Turquia Lanches — site institucional, catálogo e pedidos da loja em Parque Nanci, Maricá/RJ.

Produção: https://turquia-marica.vercel.app/  
GitHub: `lnpott/Turquia-Marica`  
Vercel: `turquia-marica`  
Supabase: `turquia-lanches`, ref `sxpsewnfgpkppqivzvcc`, região `sa-east-1`.

Supabase é a fonte persistente de catálogo, preços, zonas e pedidos. O navegador não define valores financeiros. WhatsApp é canal complementar após persistência e não prova que a loja aceitou ou recebeu o pedido.

## Estado observado em 11/12/2026 (BRT)

| Componente | Evidência | Estado |
|---|---|---|
| GitHub main | Commit `164f67193f068573d0757ab8c9b67ab947aed46d` | Acessível |
| Vercel produção | Deployment `dpl_6UEuxHe7bpkZhdMT8irr3AUwtDbC` | READY |
| Homepage | HTTP 200 | Smoke básico aprovado |
| `/api/health` | HTTP 200 | Liveness apenas, não readiness do banco |
| `/api/admin` sem token | HTTP 401 | Proteção básica observada |
| Supabase principal | `ACTIVE_HEALTHY` em 12/12; P0 ainda em andamento | **Migrations divergentes e default ACL pendente** |
| PR #92 | Merged em 12/12/2026 | Allowlist corrigida em documentação; toggles Data API ainda manuais |

Consulta read-only de 12/12 confirmou `ACTIVE_HEALTHY`, PostgreSQL 17.12, oito tabelas com RLS e dados preservados. Não foi necessária restauração. As evidências antigas de 06/12 continuam históricas.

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

1. **P0:** PR #94 aberta para alinhar os oito timestamps locais ao ledger remoto; CI `npm run check` aprovado e E2E em execução. Diagnosticar `MIGRATIONS_FAILED` após a reconciliação. ACL de `supabase_admin` permanece como risco residual documentado, sem tentativa de elevação.
2. **P1:** PR #92 merged. O proprietário ainda precisa expor no Dashboard as oito tabelas (cinco de catálogo/entrega e três de pedidos para o backend) e `create_order(jsonb)`. Manter `handle_updated_at()` fora, auto-exposure OFF e sem GRANT/policies públicos nas tabelas de pedidos. Validar os endpoints após salvar.
3. **P2:** testar catálogo, preços, checkout, opções, RPC, snapshots, idempotência e admin. Criar readiness check real separado do health de liveness.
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


## Atualização operacional — 12/12/2026

- PR #92 merged (`ce846fc`); a documentação agora inclui as três tabelas de pedidos exigidas pelo endpoint administrativo, mantendo-as sem acesso para `anon`/`authenticated`.
- PR #94 reconcilia no Git as oito migrations já aplicadas no Supabase. Não executou SQL remoto; aguarda E2E/CI.
- Vercel Production publicou o commit `ce846fc` como READY; `/api/health` respondeu 200. `/api/admin` sem token respondeu 401, comportamento esperado.
- Variáveis Vercel necessárias constam configuradas para Production; valores secretos não foram lidos.
- Ainda bloqueia a validação ponta a ponta: a allowlist efetiva de Exposed tables/functions precisa ser salva no Dashboard. Expor as oito tabelas e `create_order(jsonb)`; manter `handle_updated_at()` fora, auto-exposure OFF e as tabelas de pedidos sem grants/policies públicos.
- A branch Supabase `main` continua `MIGRATIONS_FAILED` com preview `ACTIVE_HEALTHY`; investigar após a reconciliação, sem reset/rebase/merge automático.
- Catálogo comercial não está pronto para lançamento: preços são de teste (R$ 14,12 no baseline) e não há grupos/opções cadastrados. Não publicar nem criar pedidos reais sem confirmação da loja.
