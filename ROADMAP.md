# ROADMAP — Turquia Lanches

> Estado real + plano ordenado de execução.
> Atualizado em: 12/12/2026 (BRT).
> Conceito e princípios ficam em `PRODUTO.md`.

## Estado atual (confirmado)

| Item | Valor |
|------|-------|
| Branch `main` | `18abba2790824efd69be595e25ee5e2708247451` |
| Últimas PRs integradas | #111 (docs), #113 (admin) |
| PR #112 | Fechada como supersedida |
| PRs abertas | Nenhuma |
| Issue aberta | [#114 — Admin Fase 2](https://github.com/lnpott/Turquia-Marica/issues/114) |
| Vercel Production | `dpl_8G4ztqmxxpuxE73j1cg6KtbQhzLS` READY, região `gru1` |
| `/api/ready` | 200 — catalog ok, orders blocked, serverAdmin ok, checkoutEnabled=false |
| `/api/admin` sem token | 401 |
| Supabase | ACTIVE_HEALTHY, 18 produtos (todos R$ 14,12 de teste), 5 categorias, 3 zonas, 1 pedido histórico |
| Checkout Production | Desativado de propósito |

**Importante:** o painel admin foi estabilizado (sessão, validação, feedback, testes), mas a validação ponta a ponta com gravação real no banco **ainda não foi executada**.

## O que já está entregue (resumo)

- Site institucional + catálogo remoto
- Sacola e checkout com bloqueios de segurança
- API de pedidos + RPC `create_order` (com idempotência)
- Painel `/admin` mínimo e endurecido (login em memória, PATCH de preço e status, listagem de pedidos)
- Kill switches de checkout
- Documentação de conceito e regras de agentes

## Próximos passos (ordem segura)

### P1 — Validação real do admin (Issue #114)

Prioridade máxima agora.

- [ ] Entrar no `/admin` com token legítimo (sem registrar o token)
- [ ] Confirmar GET de produtos e pedidos em Production
- [ ] PATCH controlado de disponibilidade em produto de teste e restaurar
- [ ] PATCH controlado de preço com valor de teste autorizado e restaurar
- [ ] Confirmar persistência em `products.price_cents` e sincronização da vitrine
- [ ] Testar logout / 401 / erros
- [ ] Registrar evidências no `REGISTRO-OPERACIONAL.md`

**Não** alterar preços comerciais reais. **Não** criar pedidos de teste enquanto o isolamento do Preview não estiver comprovado.

### P2 — Completar o painel administrativo

- CRUD de categorias
- Cadastro/edição completa de produtos (nome, descrição, imagem, categoria, ordem)
- Gestão de grupos e opções (limites min/max, obrigatoriedade, acréscimos)
- Gestão de zonas de entrega e taxas
- Histórico/paginação de pedidos
- Auditoria de alterações administrativas (sem registrar tokens)

### P3 — Dados comerciais e aceite da loja

- Preços oficiais reais (sair do R$ 14,12 de teste)
- Opcionais, taxas, zonas, horários confirmados
- Aceite comercial e operacional formal
- Checklist de lançamento assinado

### P4 — Liberação controlada

- Confirmar isolamento do banco de Preview
- Reativar checkout somente após P1–P3
- Smoke final + monitoramento

## Bloqueios ativos

- Preços de teste ainda no banco (não são comerciais)
- Default ACL residual de `supabase_admin` (risco conhecido, não corrigido)
- Validação ponta a ponta do admin ainda pendente
- Checkout propositalmente desligado

## Regras de avanço

1. Não declarar nada “pronto” sem evidência (código + serviço remoto + teste + registro).
2. Tudo que acontecer — mesmo sem PR ou commit — vai para o `documentacao/REGISTRO-OPERACIONAL.md`.
3. Uma mudança de estado real exige atualização deste `ROADMAP.md`.
4. Não pular etapas por pressa.
5. Não inventar dados comerciais nem ativar checkout sem aceite explícito.

---

Próxima ação imediata: executar o P1 da issue #114 e registrar o resultado.
