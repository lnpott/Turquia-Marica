# Registro operacional — Turquia Lanches

Regra permanente: em cada sessão ops, registrar **o que foi** e **o que não foi** feito.

---

## Sessão 05/12/2026 (BRT) — Fase B parcial (REST) + script SQL

### O que foi feito

1. Autorização do usuário para tentar Fase B; sem conector Supabase Management/SQL no ambiente do assistente.
2. Read-only via **REST anon** (chave pública do bundle):
   - 18 produtos, todos `price_cents=1412`
   - 5 categorias; 3 zonas ativas
   - `orders` / `order_items` vazios para anon
3. Criado script **100% read-only**: `supabase/scripts/fase-b-readonly-audit.sql`
4. Guia: `documentacao/FASE-B-READONLY.md` (prompt + passos no Dashboard)

### O que não foi feito

- [ ] Executar SQL de grants/TRUNCATE no Dashboard (requer ação no SQL Editor)
- [ ] Aplicar migration de hardening
- [ ] Qualquer escrita no banco

### Conclusão parcial

Catálogo remoto **acessível** e alinhado ao snapshot de preços fictícios. Risco de TRUNCATE público **não reconfirmado** nesta sessão — permanece o finding da auditoria 04/12 até rodar o script.

### Próximo passo

1. Rodar `fase-b-readonly-audit.sql` no SQL Editor e anexar resultados (queries 4, 5 e 8).
2. Aplicar migration de grants no Supabase (`20261205120000_harden_public_privileges.sql`).
3. Reconciliar migrations local × remoto.
4. Validar PATCH admin / idempotência / pedido real.
5. Atualizar preços comerciais e fotos.

---

## Sessão 05/12/2026 (BRT) — continuação: Fase A smoke pós-#76

**Responsável da conta GitHub:** `lnpott`  
**Assistente:** Grok  
**Horário aproximado:** ~03:56 -03

### O que foi feito

1. PR **#77** (docs registro + próximos passos) já estava mergeada; PR **#66** fechada.
2. **Fase A — smoke produção** (somente leitura HTTP):
   - `GET /api/health` → **200** `application/json` `{ status: "ok", service: "turquia-lanches", timestamp }`
   - `GET /` → **200** `text/html` (SPA Turquia Lanches)
   - `POST /api/orders` com body `{}` → **400** `ORDER_REJECTED` / `INVALID_IDEMPOTENCY_KEY` (handler vivo, validação ativa)
   - `GET /api/admin` sem token → **401** `UNAUTHORIZED`
3. Vercel projeto `turquia-marica` (`prj_7POeJLsuXiscd9oFqOGwLsQnjogZ`): deployment produção `READY` (`dpl_5iM47UTNXyqwTL9UrZfeuwXvnMAn`); `nodeVersion` setting **24.x** (engines do repo continua 22.x).
4. Tentativa de iniciar **Fase B** (Supabase read-only): **conector Supabase não disponível** nesta sessão (não listado em conectores disponíveis). Sem SQL read-only novo.

### O que não foi feito

- [ ] Reconsulta de grants/TRUNCATE/policies no remoto (depende de acesso Supabase)
- [ ] Reconciliação de migrations local × remoto
- [ ] Aplicação da migration de grants (staging ou produção)
- [ ] Smoke de checkout no browser (bloqueio visual com catálogo falho)
- [ ] Validação admin com token real
- [ ] Pedido de teste / idempotência com autorização
- [ ] Preços comerciais / fotos

### Evidências

| Check | Resultado |
|-------|-----------|
| Health | 200 JSON ok |
| Homepage | 200 HTML |
| Orders validação | 400 INVALID_IDEMPOTENCY_KEY |
| Admin sem auth | 401 UNAUTHORIZED |
| Supabase API | Indisponível neste ambiente |

### Riscos residuais (inalterados)

1. Grants públicos com TRUNCATE no remoto (baseline 04/12) até Fase B+C.
2. Preços fictícios R$ 14,12.
3. Node Vercel 24.x vs `engines` 22.x (build histórico usou 22.x via package.json).

### Próximo passo permitido

1. Conectar/autorizar acesso Supabase (dashboard SQL ou conector) e executar **somente** consultas read-only de grants/policies/migrations.
2. Ou, com autorização explícita, preparar staging para migration `20261205120000_harden_public_privileges.sql`.

---

## Sessão 05/12/2026 (BRT) — Prioridade 1 código + registro

**Responsável da conta GitHub:** `lnpott`  
**Assistente:** Grok (execução sob pedido explícito)  
**Janela aproximada:** ~03:00–03:50 -03

### O que foi feito

1. Análise da auditoria `documentacao/AUDITORIA-2026-12-04.md` e do plano `documentacao/PLANO_GROK_IMPLEMENTACAO.md`.
2. Plano de melhoria Prioridade 1 definido (seed, checkout provisório, grants, health).
3. Branch `fix/priority1-seed-checkout-grants-health` criada a partir da `main`.
4. Implementação e commits:
   - Seed preserva `products.price_cents` (migration + `apply_remote_full.sql`).
   - `useCatalog` expõe `remoteConfirmed` / `status: provisional|ready`.
   - `CheckoutPage` exige `remoteConfirmed === true` para enviar.
   - Migration nova `20261205120000_harden_public_privileges.sql` (somente no repo).
   - `api/health.js` JSON de liveness.
   - `vercel.json` rewrite exclui `/api/*`.
5. PR **#76** aberta, CI `quality` verde, Vercel preview OK.
6. Merge squash em `main` sob pedido do usuário: commit `d1776064a337d4f3da2c499cd91677451de0ea61` (`merged_by: lnpott`).
7. Pós-merge: `GET https://turquia-marica.vercel.app/api/health` → **200** `application/json`.
8. Registro operacional e `PROXIMOS-PASSOS.md` atualizados (PR #77).

### O que não foi feito (naquela janela)

- [ ] Aplicar migration de grants no Supabase.
- [ ] Reconciliar migrations remoto.
- [ ] Validar PATCH admin / idempotência / pedido real.
- [ ] Preços comerciais e fotos.

### Evidências

| Item | Evidência |
|------|-----------|
| PR #76 | https://github.com/lnpott/Turquia-Marica/pull/76 |
| PR #77 | https://github.com/lnpott/Turquia-Marica/pull/77 |
| SHA referência | `d1776064` (código #76); docs posteriores em main via #77 |