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
