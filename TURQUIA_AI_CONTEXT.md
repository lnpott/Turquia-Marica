# TURQUIA_AI_CONTEXT.md — Contexto canônico para agentes de IA

> **Leitura obrigatória antes de qualquer trabalho neste repositório.**
> Última consolidação: 11/12/2026 (BRT).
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
| PR #92 | Aberta, mergeable, dois findings não resolvidos | Não mesclar como está |

A consulta ao Supabase retornou INACTIVE e impediu revalidar tabelas/migrations nessa sessão. As evidências de banco datadas de 06/12 são históricas, não devem ser apresentadas como estado remoto atual até nova consulta.

## Implementações já existentes no repositório

- Catálogo remoto e fallback local explicitamente provisório.
- Checkout bloqueia envio se catálogo/preço remoto não está confirmado.
- API de pedidos e RPC transacional `create_order(jsonb)`.
- Idempotência e snapshots de itens/opcionais.
- API e painel administrativo protegidos por `ADMIN_TOKEN`.
- Migration de hardening de privilégios/RLS e migration GROK-03 de snapshots.
- PRs #76, #83, #85, #87, #88, #90 e #91 integradas; #89 encerrada sem merge.
- PR #92 permanece aberta com findings sobre allowlist de tabelas de pedidos e default ACL do role interno `supabase_admin`.

Implementação no código não equivale a integração atual validada enquanto o Supabase estiver inativo.

## Plano obrigatório

Leia e siga [documentacao/PLANO-EXECUCAO-2026-12-11.md](documentacao/PLANO-EXECUCAO-2026-12-11.md). Ordem:

1. **P0:** concluir a reconciliação do ledger remoto com os arquivos GitHub, diagnosticar `MIGRATIONS_FAILED` na branch listada e tratar o default ACL de `supabase_admin` por via administrativa autorizada. Auditoria read-only inicial feita em 12/12.
2. **P1:** corrigir PR #92. A allowlist deve considerar as oito tabelas usadas pela aplicação; expor apenas `create_order(jsonb)`, não `handle_updated_at()`. Manter auto-exposure OFF e negar acesso direto público às três tabelas de pedidos. Resolver/documentar separadamente o default ACL de `supabase_admin`.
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
