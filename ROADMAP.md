# ROADMAP — Turquia Lanches

> Estado real + plano ordenado de execução.
> Atualizado em: 19/12/2026 (BRT).
> Conceito e princípios ficam em `PRODUTO.md`.

## Estado atual (confirmado)

| Item | Valor |
|------|-------|
| Branch `main` | `81bf65e80b96d43e8f70e0e32d1161db3941d4a9` |
| Últimas PRs integradas | #113 (admin), #115 (docs/limpeza) |
| PRs abertas | Nenhuma |
| Issue aberta | [#114 — Admin Fase 2](https://github.com/lnpott/Turquia-Marica/issues/114) |
| Vercel Production | READY no commit `81bf65e` (alias `turquia-marica.vercel.app`) |
| `/api/health` | 200 — `{status:ok,service:turquia-lanches}` |
| `/api/ready` | 200 — catalog ok, orders blocked, serverAdmin ok, checkoutEnabled=false |
| `/api/admin` sem token | 401 |
| Unit tests | 123/123 passed (19/12/2026) |
| Supabase | ACTIVE_HEALTHY, 18 produtos (todos R$ 14,12 de teste), 5 categorias, 3 zonas, 1 pedido histórico |
| Checkout Production | Desativado de propósito |

**Importante:** o painel admin está estabilizado no código e coberto por testes unitários. Smoke unauthenticated em Production confirma 401 e readiness. A **validação ponta a ponta autenticada com gravação real ainda não foi executada** — bloqueada apenas pela ausência de `ADMIN_TOKEN` autorizado no ambiente de validação.

## O que já está entregue (resumo)

- Site institucional + catálogo remoto
- Sacola e checkout com bloqueios de segurança
- API de pedidos + RPC `create_order` (com idempotência)
- Painel `/admin` mínimo e endurecido (login em memória, PATCH de preço e status, listagem de pedidos)
- Kill switches de checkout
- Documentação de conceito e regras de agentes
- Suíte de testes (admin API, validação de IDs, painel, ready, orders)

## Próximos passos (ordem segura)

### P1 — Validação real do admin (Issue #114)

Prioridade máxima agora. Código e smoke unauthenticated OK; falta o passo autorizado.

- [x] Confirmar baseline `main` = Production SHA e testes verdes
- [x] Confirmar `/api/admin` sem token → 401 em Production
- [x] Confirmar `/api/ready` com serverAdmin ok e checkout desligado
- [ ] Entrar no `/admin` com token legítimo (sem registrar o token) — **requer ação manual do responsável**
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

- Credencial `ADMIN_TOKEN` não disponível no ambiente de validação automatizada (bloqueia P1 autenticado)
- Preços de teste ainda no banco (não são comerciais)
- Default ACL residual de `supabase_admin` (risco conhecido, não corrigido; requer membership administrativa)
- Isolamento do banco Preview ainda não comprovado
- Checkout propositalmente desligado

## Regras de avanço

1. Não declarar nada “pronto” sem evidência (código + serviço remoto + teste + registro).
2. Tudo que acontecer — mesmo sem PR ou commit — vai para o `documentacao/REGISTRO-OPERACIONAL.md`.
3. Uma mudança de estado real exige atualização deste `ROADMAP.md`.
4. Não pular etapas por pressa.
5. Não inventar dados comerciais nem ativar checkout sem aceite explícito.

---

Próxima ação imediata: o responsável entrega o `ADMIN_TOKEN` por canal seguro e executa (ou autoriza) o procedimento P1 documentado no `REGISTRO-OPERACIONAL.md` de 19/12/2026.
