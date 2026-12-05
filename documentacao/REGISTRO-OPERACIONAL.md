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

Rodar `fase-b-readonly-audit.sql` no SQL Editor e anexar resultados (queries 4, 5 e 8).

---

## Sessões anteriores (05/12)

- Prioridade 1 código: PR #76 mergeada (`d1776064`); health JSON OK.
- Docs ops: PR #77.
- Fase A smoke HTTP: health 200, home 200, orders 400 validação, admin 401.
