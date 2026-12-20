# ROADMAP — Turquia Lanches

> Estado real + plano ordenado de execução.
> Atualizado em: 19/12/2026 (BRT).
> Conceito e princípios ficam em `PRODUTO.md`.

## Estado atual (confirmado 19/12/2026 ~04:17 -03)

| Item | Valor |
|------|-------|
| Branch `main` | `84fd35de9e743152b26a496a425ac7ff2ec6621d` |
| Últimas PRs integradas | #113 (admin), #115 (docs), #116 (docs ops consolidação) |
| PR aberta | #117 (REGISTRO unificado) |
| Issue aberta | [#114 — Admin Fase 2](https://github.com/lnpott/Turquia-Marica/issues/114) |
| Vercel Production | `dpl_8dqeQ9JTtuKUkQpvozRAHK3tKzur` READY, SHA **`84fd35d`** (= main) |
| `/api/health` | 200 |
| `/api/ready` | 200 — catalog ok, orders blocked, serverAdmin ok, checkoutEnabled=false |
| `/api/admin` sem token | 401 (GET e PATCH) |
| Unit tests | 123/123 passed |
| Lint / build | 0 errors; build + audit:demo-leak limpo |
| Supabase | 11 migrations no repo; RPC/grants já trabalhados; 18 produtos @ R$ 14,12 teste |
| Checkout Production | Desativado de propósito |

**Unificação:** Supabase (RPC `create_order`, revoke de grants, kill switches) já aplicado em sessões anteriores — **não reaplicar SQL**. Admin no código + testes OK; falta validação autenticada manual.

## O que já está entregue

- Site institucional + catálogo remoto
- Sacola e checkout com bloqueios
- API de pedidos + RPC `create_order` (idempotência)
- Painel `/admin` mínimo endurecido
- Kill switches de checkout
- Documentação canônica e suíte de testes (123)

## Próximos passos (ordem segura)

### P1 — Validação real do admin (Issue #114) — parcial

- [x] Baseline main = Production SHA
- [x] Smoke unauthenticated (health/ready/admin 401/home)
- [x] Testes 123/123 + lint + build
- [x] `ADMIN_TOKEN` existe na Vercel (valor só no Dashboard)
- [ ] Autenticar no `/admin` (manual)
- [ ] GET produtos/pedidos autenticado
- [ ] PATCH status produto de teste + restaurar
- [ ] Logout / 401 / registrar evidências sem token

### P2 — Completar o painel administrativo
### P3 — Dados comerciais e aceite da loja
### P4 — Isolamento Preview + liberação checkout

## Bloqueios ativos

1. P1 autenticado pendente (token no Dashboard Vercel; conector não lê sensitive)
2. Preços de teste no banco
3. Default ACL residual `supabase_admin`
4. Isolamento Preview não comprovado
5. Checkout desligado de propósito

## Regras de avanço

1. Evidência obrigatória.
2. Tudo no `documentacao/REGISTRO-OPERACIONAL.md`.
3. Não inventar dados comerciais nem ativar checkout sem aceite.
4. Não reaplicar migrations Supabase sem regressão.

---

**Agora:** merge #117 se CI verde → teste manual `/admin` (2 min) → registrar → só então P2/P3.

---

## Passo a passo — `/admin` + Pedido + WhatsApp + Supabase (PR #118)

1. **Validar `/admin`:** acessar `/admin` no Preview, autenticar com `ADMIN_TOKEN`, conferir listagem de produtos/pedidos e testar `PATCH` de preço (restaurando o valor original após o teste).
2. **Realizar pedido de teste:** no Preview (`VITE_CHECKOUT_ENABLED=true`), montar sacola, preencher checkout (com aviso de envio completo pelo WhatsApp) e confirmar.
3. **Conferir persistência no Supabase:** validar que o pedido foi gravado via `POST /api/orders` → `create_order(jsonb)` com snapshot de itens/opcionais e totais calculados no servidor.
4. **Conferir WhatsApp:** abrir o resumo pelo botão da confirmação (`OrderConfirmedPage`) ou pelo botão **WhatsApp** do pedido no `/admin`, validando todas as informações (itens, opcionais, endereço, pagamento e total) no número de teste (`VITE_WHATSAPP_PHONE`).
5. **Registrar e liberar:** registrar evidências em `REGISTRO-OPERACIONAL.md`, concluir P2/P3 e só então habilitar checkout em Production.
