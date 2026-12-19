# Registro operacional — Turquia Lanches

Regra permanente: em cada sessão ops, registrar **o que foi** e **o que não foi** feito.

---

## Sessão 19/12/2026 (BRT) — Consolidação unificada + P1 admin parcial (#116 mergeada)

**Responsável:** `lnpott`  
**Assistente:** Grok  
**Horário:** ~02:40–04:17 -03

### Baseline unificado (evidência)

| Item | Valor | Evidência |
|------|-------|-----------|
| `main` pós-#116 | `84fd35d` (squash de #116 sobre `81bf65e`) | GitHub merge |
| Production | `dpl_8dqeQ9JTtuKUkQpvozRAHK3tKzur` READY, SHA **`84fd35d`** (= main) | Vercel API 19/12 ~04:17 |
| PR #116 | merged, quality **success** | GitHub Actions |
| Issue #114 | open (P1 autenticado pendente) | GitHub |
| `/api/health` | 200 | curl |
| `/api/ready` | 200, checkoutEnabled=false, publicCatalog=ok, publicOrders=blocked, serverAdmin=ok | curl |
| `/api/admin` sem token | 401 (GET e PATCH) | curl |
| Unit tests / lint / build | 123/123; 0 errors; build limpo | npm ~04:17 |
| Migrations no repo | 11 arquivos | `supabase/migrations` |

### Supabase — já consolidado (GPT/Codex + migrations; **não reexecutar**)

- Projeto `sxpsewnfgpkppqivzvcc` ACTIVE_HEALTHY (baseline documentado)
- Ledger: init → delivery_zones → create_order_rpc → grants → option snapshots → hardening → revoke catalog writes → disable order creation → revoke service_role inserts → **enable_order_creation_rpc**
- RPC `create_order(jsonb)`: EXECUTE para `service_role`; anon/authenticated sem EXECUTE
- Pedidos: sem grants diretos para anon/authenticated; service_role sem INSERT direto
- Catálogo: SELECT público; writes anon/authenticated revogados
- Dados: 18 produtos `price_cents=1412` (teste), 5 categorias, 3 zonas, 1 pedido histórico
- Riscos residuais: default ACL `supabase_admin`; DELETE/TRUNCATE em service_role; isolamento Preview não comprovado

**Nenhuma migration aplicada nesta sessão Grok.**

### O que foi feito (Grok 19/12)

1. Smoke Production unauthenticated (health/ready/admin 401/home).
2. `ADMIN_TOKEN` existe na Vercel (sensitive); valor não legível pelo conector.
3. Código admin + 123 testes + lint + build OK.
4. PR #116 mergeada (`84fd35d`); Production alinhada ao mesmo SHA.
5. Docs canônicas + este REGISTRO unificados (PR #117).

### O que não foi feito

- GET/PATCH autenticado no `/admin` (token só no Dashboard)
- Preços comerciais, pedidos, checkout
- Correção default ACL neste ambiente
- Prova formal de isolamento Preview

### Procedimento manual restante (P1 autenticado — 2 min)

1. Vercel → Environment Variables → revelar `ADMIN_TOKEN` (só na tela).
2. https://turquia-marica.vercel.app/admin → autenticar.
3. GET produtos/pedidos; PATCH status produto teste → restaurar; logout/401.
4. Registrar evidências **sem** token neste REGISTRO.

### Conclusão

Estado unificado: `main` = Production = `84fd35d`. Supabase operacional (trabalho GPT anterior). P1 autenticado é o próximo gate humano. Checkout desligado. Custo R$ 0.

---

## Índice do histórico pré-19/12

Texto integral em `git show 81bf65e:documentacao/REGISTRO-OPERACIONAL.md`.

| Período | Temas |
|---------|--------|
| 12/12/2026 | Preview checkout; WhatsApp; RPC reabilitada; plano P0–P5; grants/ACL |
| 11/12/2026 | `/api/ready`; PRs #96–#99; probes RPC; kill switch; opções |
| 05/12/2026 | Fase A/B; Prioridade 1; GROK-00/01 auditoria Supabase |
