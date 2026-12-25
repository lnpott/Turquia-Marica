# ROADMAP — Turquia Lanches

> Estado real + plano ordenado de execução.
> Atualizado em: 25/12/2026 (BRT).
> Conceito e princípios ficam em `PRODUTO.md`.

## Estado atual (confirmado 25/12/2026)

| Item | Valor |
|------|-------|
| Branch `main` | `b2eacf508109d4e10562e2c3b0ff4dcee13d71d6` |
| Últimas PRs integradas | #118 (WhatsApp por pedido), #119 (painel completo: produtos, opcionais, entrega, WhatsApp), #120 (validações de transição, categoria, image_url e edição inline) |
| Vercel Production | `dpl_C583VWrqxNMohumeKfYCV6KsHY8y` READY, SHA **`b2eacf5`** (= main), região gru1 |
| `/api/health` | 200 (smoke histórico) |
| `/api/ready` | 200 — catalog ok, orders blocked, serverAdmin ok, checkoutEnabled=false |
| `/api/admin` sem token | 401 |
| Supabase | ACTIVE_HEALTHY, 11 migrations; 18 produtos @ R$ 14,12 (teste); opcionais = 0 registros |
| Checkout Production | Desativado de propósito |

**Situação:** Admin ampliado (CRUD de produtos, grupos/opções, zonas de entrega, status de pedidos com transições validadas, botões WhatsApp) está no código e em produção. Falta validação autenticada completa e dados comerciais reais.

## O que já está entregue

- Site institucional + catálogo remoto
- Sacola e checkout com bloqueios
- API de pedidos + RPC `create_order` (idempotência)
- Painel `/admin` ampliado (produtos, opcionais, entrega, pedidos, WhatsApp)
- Validações de transição de status, categoria e image_url
- Kill switches de checkout
- Documentação canônica (agora alinhada)

## Próximos passos (ordem segura)

### P0 — Validação autenticada completa do Admin (gate atual)

- [ ] Login real com `ADMIN_TOKEN`
- [ ] Listagem de produtos e pedidos
- [ ] Criação/edição de grupo de opcionais + opção (reversível)
- [ ] Edição de produto (preço de teste, status, categoria, image_url) + restauração
- [ ] Edição de zona de entrega
- [ ] Atualização de status de pedido (respeitando transições)
- [ ] Botão WhatsApp e conteúdo da mensagem
- [ ] Logout / token inválido / sessão expirada
- [ ] Registrar evidências no REGISTRO (sem segredos)

### P1 — Dados comerciais e aceite da loja

- [ ] Preços reais confirmados (substituir R$ 14,12)
- [ ] Produtos, opcionais, zonas/taxas e horários confirmados pela loja
- [ ] Aceite comercial formal registrado

### P2 — Testes ponta a ponta no Preview

- [ ] Catálogo + opcionais + carrinho + cálculo servidor + RPC + snapshot + WhatsApp
- [ ] Isolamento Preview comprovado

### P3 — Liberação controlada do checkout

Somente após P0 + P1 + P2. Manter kill switches até aceite explícito.

## Bloqueios ativos

1. Validação autenticada do Admin ampliado pendente
2. Preços de teste no banco (não liberar checkout)
3. Opcionais sem dados cadastrados
4. Aceite comercial da loja pendente
5. Isolamento Preview não comprovado formalmente
6. Default ACL residual `supabase_admin` (risco residual conhecido)

## Regras de avanço

1. Evidência obrigatória.
2. Tudo no `documentacao/REGISTRO-OPERACIONAL.md`.
3. Não inventar dados comerciais nem ativar checkout sem aceite.
4. Não reaplicar migrations Supabase sem regressão.
5. Testes com dados controlados e reversíveis. Não criar pedidos comerciais falsos em produção.

---

**Agora:** validação autenticada completa do Admin → registrar → só então dados comerciais e Preview e2e.
