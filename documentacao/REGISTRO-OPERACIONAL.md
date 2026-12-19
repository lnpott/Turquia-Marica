# Registro operacional — Turquia Lanches

Regra permanente: em cada sessão ops, registrar **o que foi** e **o que não foi** feito.

---

## Sessão 19/12/2026 (BRT) — Consolidação unificada + P1 admin parcial (#116 mergeada)

**Responsável:** `lnpott`  
**Assistente:** Grok  
**Horário:** ~02:40–04:15 -03

### Baseline unificado (evidência)

| Item | Valor | Evidência |
|------|-------|-----------|
| `main` pós-#116 | `84fd35d` (squash de #116 sobre `81bf65e`) | GitHub merge |
| Production | `dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy` READY, SHA `81bf65e` | Vercel API |
| PR #116 | merged, quality **success** | GitHub Actions |
| Issue #114 | open (P1 autenticado pendente) | GitHub |
| `/api/health` | 200 | curl 19/12 |
| `/api/ready` | 200, checkoutEnabled=false, publicCatalog=ok, publicOrders=blocked, serverAdmin=ok | curl |
| `/api/admin` sem token | 401 | curl |
| Unit tests | 123/123 | vitest |
| Migrations no repo | 11 arquivos | `supabase/migrations` |

### Supabase — já consolidado (GPT/Codex + migrations; **não reexecutar**)

- Projeto `sxpsewnfgpkppqivzvcc` ACTIVE_HEALTHY (baseline documentado)
- Ledger versionado: init → delivery_zones → create_order_rpc → grants → option snapshots → hardening → revoke catalog writes → disable order creation → revoke service_role inserts → **enable_order_creation_rpc**
- RPC `create_order(jsonb)`: EXECUTE para `service_role`; anon/authenticated sem EXECUTE
- Pedidos: anon/authenticated sem grants diretos; service_role sem INSERT direto (criação via RPC)
- Catálogo: SELECT público; writes anon/authenticated revogados
- Dados: 18 produtos `price_cents=1412` (teste), 5 categorias, 3 zonas, 1 pedido histórico
- Riscos residuais: default ACL `supabase_admin`; DELETE/TRUNCATE em service_role; isolamento Preview não comprovado

**Nenhuma migration aplicada nesta sessão Grok.**

### O que foi feito (Grok 19/12)

1. Smoke Production unauthenticated revalidado.
2. Confirmado: `ADMIN_TOKEN` existe na Vercel (sensitive); valor não legível pelo conector.
3. Código admin + 123 testes + build OK.
4. PR #116 mergeada em main (`84fd35d`).
5. Docs canônicas unificadas (`ROADMAP`, `TURQUIA_AI_CONTEXT`, este REGISTRO).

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

Estado unificado em main. Supabase operacional conforme trabalho GPT anterior. P1 autenticado é o próximo gate humano. Checkout desligado. Custo R$ 0.

---

## Índice do histórico pré-19/12

O texto integral das sessões anteriores está no commit `81bf65e` (`documentacao/REGISTRO-OPERACIONAL.md`). Resumo do que já foi registrado:

| Período | Temas |
|---------|--------|
| 12/12/2026 | Preview checkout env; WhatsApp `VITE_WHATSAPP_PHONE`; RPC `create_order` reabilitada; auditoria plano P0–P5; consolidação pós-Gemini; grants/ACL documentados |
| 11/12/2026 | `/api/ready`; PRs #96–#99; probes RPC; kill switch checkout; opções de produto |
| 05/12/2026 | Fase A smoke; Fase B read-only; Prioridade 1 (seed/checkout/grants/health); GROK-00/01 auditoria Supabase |

Para auditoria forense, usar: `git show 81bf65e:documentacao/REGISTRO-OPERACIONAL.md`.
