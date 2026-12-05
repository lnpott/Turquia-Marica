# Próximos passos operacionais — Turquia Lanches

> **Atualização vigente: 05/12/2026 (BRT)** — pós PR #76/#77 e smoke Fase A.
> Fontes: `documentacao/REGISTRO-OPERACIONAL.md`, `documentacao/AUDITORIA-2026-12-04.md`, `documentacao/PLANO_GROK_IMPLEMENTACAO.md`.

## Status atual

| Tema | Situação |
|---|---|
| Código Prioridade 1 (#76) | Em produção (seed, checkout provisório, health) |
| Docs ops (#77) | Mergeado |
| `/api/health` produção | **Validado** 200 JSON |
| Homepage produção | **Validado** 200 HTML |
| `/api/orders` validação | **Validado** 400 em payload inválido |
| `/api/admin` sem token | **Validado** 401 |
| Migration grants no remoto | **Não aplicada** |
| Fase B Supabase read-only | **Bloqueada** neste ambiente (sem conector Supabase) |
| Preços comerciais | Pendente loja |

## Plano imediato

### Fase A — Smoke pós-#76

**Concluída** (HTTP). Falta opcional: smoke visual de checkout no browser com falha de catálogo.

### Fase B — Supabase read-only (próxima ação bloqueante)

Requer acesso ao projeto `sxpsewnfgpkppqivzvcc` (dashboard SQL ou conector):

1. Status `ACTIVE_HEALTHY`.
2. Grants efetivos de `anon`/`authenticated` (TRUNCATE nas 7 tabelas?).
3. Policies, sequences, `handle_updated_at` search_path.
4. Histórico de migrations remoto × local.
5. **Zero** DDL/DML/seed até staging + autorização.

### Fase C — Staging hardening

Aplicar `supabase/migrations/20261205120000_harden_public_privileges.sql` só em staging; testar TRUNCATE negado e leitura restrita.

### Fase D — Ops controlada

Admin preço, idempotência, pedido de teste com autorização.

### Fase E — Comercial

Preços reais, fotos, checklist.

## Critério de pronto para operação real

- [x] Seed não sobrescreve preço (código)
- [x] Checkout bloqueia provisório (código)
- [x] Health JSON em produção
- [x] Smoke HTTP APIs básicas
- [ ] Grants/TRUNCATE corrigidos no remoto
- [ ] Migrations reconciliadas
- [ ] Admin preço validado
- [ ] Idempotência validada
- [ ] Preços comerciais + checklist

## Restrições

- Não aplicar SQL em produção sem staging + autorização.
- Não criar pedido real sem autorização operacional.
- Não expor segredos.
- Registrar em `REGISTRO-OPERACIONAL.md`.
