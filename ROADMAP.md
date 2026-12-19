# ROADMAP — Turquia Lanches

> Estado real + plano ordenado de execução.
> Atualizado em: 19/12/2026 (BRT).
> Conceito e princípios ficam em `PRODUTO.md`.

## Estado atual (confirmado 19/12/2026)

| Item | Valor |
|------|-------|
| Branch `main` (antes do merge #116) | `81bf65e80b96d43e8f70e0e32d1161db3941d4a9` |
| Últimas PRs | #113 (admin), #115 (docs); #116 (docs ops) em consolidação |
| Issue aberta | [#114 — Admin Fase 2](https://github.com/lnpott/Turquia-Marica/issues/114) |
| Vercel Production | `dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy` READY, SHA `81bf65e` |
| `/api/health` | 200 |
| `/api/ready` | 200 — catalog ok, orders blocked, serverAdmin ok, checkoutEnabled=false |
| `/api/admin` sem token | 401 |
| Unit tests | 123/123 passed |
| Supabase | 11 migrations no repo; RPC/grants já trabalhados; 18 produtos @ R$ 14,12 teste |
| Checkout Production | Desativado de propósito |

**Unificação:** trabalho Supabase (RPC `create_order`, revoke de grants, kill switches) já foi aplicado em sessões anteriores (GPT/Codex + migrations versionadas). Esta consolidação **não** reaplica SQL. O painel admin está no código + testes; falta só validação autenticada manual.

## O que já está entregue

- Site institucional + catálogo remoto (Supabase)
- Sacola e checkout com bloqueios de segurança
- API de pedidos + RPC `create_order` (idempotência) para `service_role`
- Painel `/admin` mínimo endurecido (sessão em memória, PATCH preço/status, listagem)
- Kill switches de checkout (Production `false`)
- Documentação canônica e suíte de testes

## Próximos passos (ordem segura)

### P1 — Validação real do admin (Issue #114) — parcial

- [x] Baseline main/Production + smoke unauthenticated
- [x] Confirmar `ADMIN_TOKEN` configurado na Vercel (valor só no Dashboard)
- [ ] Autenticar no `/admin` (manual — token no Dashboard Vercel)
- [ ] GET produtos/pedidos autenticado
- [ ] PATCH status em produto de teste + restaurar
- [ ] (Opcional autorizado) PATCH preço teste + restaurar
- [ ] Logout / 401 / registrar evidências sem token

### P2 — Completar o painel administrativo

- CRUD categorias, produtos, opções, zonas, horários
- Histórico/paginação de pedidos + auditoria de alterações

### P3 — Dados comerciais e aceite da loja

- Preços oficiais reais (sair do R$ 14,12)
- Opcionais, taxas, zonas, horários
- Aceite comercial formal

### P4 — Liberação controlada

- Provar isolamento do banco Preview
- Reativar checkout só após P1–P3
- Smoke final

## Bloqueios ativos

1. P1 autenticado pendente (ação humana com token no Dashboard)
2. Preços de teste no banco
3. Default ACL residual `supabase_admin`
4. Isolamento Preview não comprovado
5. Checkout desligado de propósito

## Regras de avanço

1. Evidência obrigatória (código × serviço × teste × loja).
2. Tudo no `documentacao/REGISTRO-OPERACIONAL.md`.
3. Não inventar dados comerciais nem ativar checkout sem aceite.
4. Não reaplicar migrations Supabase já alinhadas sem evidência de regressão.

---

**Agora:** merge docs #116 → teste manual `/admin` (2 min) → registrar resultado → só então P2/P3.
