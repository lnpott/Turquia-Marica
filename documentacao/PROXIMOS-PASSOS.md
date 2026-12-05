# Próximos passos operacionais — Turquia Lanches

> **Atualização vigente: 05/12/2026 (BRT)** após merge da PR #76.
> Fontes: `documentacao/REGISTRO-OPERACIONAL.md`, `documentacao/AUDITORIA-2026-12-04.md`, `documentacao/PLANO_GROK_IMPLEMENTACAO.md`.

## Status atual (código em main)

| Tema | Situação |
|---|---|
| main | `d1776064` (squash PR #76) |
| Seed | **Corrigido:** não sobrescreve `price_cents` em conflito |
| Checkout | **Corrigido:** exige `remoteConfirmed === true` |
| `/api/health` | **OK em produção** — JSON `{ status: "ok" }` |
| Migration grants | **Só no repo** (`20261205120000_harden_public_privileges.sql`) — **não aplicada** no Supabase |
| SPA `/admin` | Disponível; validação operacional de preço ainda pendente |
| Fonte de preço | Supabase `products.price_cents` |
| Valores no banco (último snapshot 04/12) | 18 produtos a R$ 14,12 (fictício) |
| Preços comerciais | Aguardando loja |
| PR #66 | Stale; substituída pela #76 |

## Plano imediato (próxima sessão ops)

### Fase A — Smoke e evidência pós-#76 (sem escrever no banco)

1. Confirmar homepage e cardápio em https://turquia-marica.vercel.app/
2. Confirmar `/api/health` → JSON (já validado 05/12).
3. Conferir que, com catálogo remoto ok, checkout habilita envio; com falha/timeout, mantém bloqueio e aviso.
4. Registrar resultado no `REGISTRO-OPERACIONAL.md`.

### Fase B — Supabase read-only + reconciliação (GROK-00 / início GROK-01)

1. Confirmar projeto `ACTIVE_HEALTHY`.
2. Reconsultar grants efetivos (especialmente TRUNCATE), policies, sequences, functions, advisors.
3. Comparar histórico de migrations remoto × local (drift conhecido em 04/12).
4. **Não** executar `db push`, seed, `apply_remote_full` nem a migration de grants até staging + autorização.

### Fase C — Staging da migration de hardening (GROK-01)

1. Aplicar `20261205120000_harden_public_privileges.sql` **somente em staging** (ou projeto descartável).
2. Testar: anon não TRUNCATE; leitura só de ativos; `create_order` via service_role; pedidos sem acesso público.
3. Só então planejar aplicação em produção com janela e rollback documentado.

### Fase D — Validação operacional controlada

1. PATCH de preço via `/admin` (único caminho de escrita) e propagação no cardápio/sacola.
2. Idempotência: mesmo `idempotencyKey` → replay sem duplicar.
3. Pedido de teste **somente com autorização explícita**.

### Fase E — Comercial e lançamento

1. Loja define preços reais → aplicar só pelo painel.
2. Fotos (`image_url`), opcionais, zonas, treino operador.
3. Assinar `CHECKLIST-LANCAMENTO.md`.

## Critério de pronto para operação real

- [x] `/admin` implementado
- [x] Fonte única de preços no Supabase
- [x] Seed não sobrescreve preço administrado (código)
- [x] Checkout bloqueia catálogo provisório (código)
- [x] Health check JSON real em produção
- [ ] Grants/TRUNCATE públicos corrigidos **no remoto**
- [ ] Migrations reconciliadas
- [ ] Edição de preço validada pelo `/admin`
- [ ] Idempotência validada
- [ ] Preços comerciais definitivos aplicados
- [ ] Checklist assinado
- [ ] Operador treinado

## Mapa GROK (resumo)

| Lote | Tema | Estado pós-#76 |
|------|------|----------------|
| GROK-00 | Baseline | Parcial (auditoria 04/12; revalidar grants no próximo smoke) |
| GROK-01 | Hardening grants/RLS | Código no repo; **não aplicado** no banco |
| GROK-02 | Reconciliar migrations | Pendente |
| GROK-03 | Governança de preço | Seed corrigido; validação admin pendente |
| GROK-04 | Catálogo/checkout | **Feito no código** (#76) |
| GROK-05 | Pedidos/idempotência | Pendente validação |
| GROK-06 | Health/runtime/chaves | Health **feito**; Node/Maps pendentes |
| GROK-07–09 | Índices, QA, lançamento | Pendente |

## Restrições permanentes

- Não aplicar SQL/migration/seed em produção sem staging + autorização.
- Não criar pedido real sem autorização operacional.
- Não expor `ADMIN_TOKEN` / service role em logs, commits ou docs.
- Registrar cada sessão em `documentacao/REGISTRO-OPERACIONAL.md`.

## Referências

- `documentacao/REGISTRO-OPERACIONAL.md`
- `documentacao/AUDITORIA-2026-12-04.md`
- `documentacao/PLANO_GROK_IMPLEMENTACAO.md`
- `documentacao/CHECKLIST-LANCAMENTO.md`
- `documentacao/OPERACAO-ADMIN.md`
- `GUIA.md` / `ROADMAP.md`
