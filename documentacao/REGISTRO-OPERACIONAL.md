# Registro operacional — Turquia Lanches

Regra permanente: em cada sessão ops, registrar **o que foi** e **o que não foi** feito.
Não substituir o código, o Git, a Vercel ou o Supabase como fonte de verdade técnica.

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
7. Pós-merge: `GET https://turquia-marica.vercel.app/api/health` → **200** `application/json` com `{"status":"ok","service":"turquia-lanches",...}` (validado em 05/12 ~06:54 UTC).
8. Este registro operacional criado e `PROXIMOS-PASSOS.md` atualizado com plano da próxima fase.

### O que não foi feito

- [ ] Aplicar migration de grants no Supabase (staging ou produção).
- [ ] Reconciliar histórico de migrations local × remoto.
- [ ] Fechar formalmente a PR #66 (stale; formulário interativo pode estar pendente).
- [ ] Validar PATCH `/admin` ponta a ponta com token real (sem documentar o valor).
- [ ] Teste de idempotência de pedido com autorização operacional.
- [ ] Pedido de teste real.
- [ ] Preços comerciais oficiais / fotos reais.
- [ ] Alinhar Node 22.x vs setting Vercel 24.x de forma deliberada no painel.
- [ ] Validar chaves Google Maps/Places (comentários ainda indicam demonstração).
- [ ] Atualizar `GUIA.md` / README com o estado pós-#76 além deste registro e dos próximos passos.

### Evidências

| Item | Evidência |
|------|-----------|
| PR mergeada | https://github.com/lnpott/Turquia-Marica/pull/76 |
| SHA main | `d1776064a337d4f3da2c499cd91677451de0ea61` |
| Health produção | HTTP 200 JSON em `/api/health` |
| Migration grants | Apenas arquivo no repo; **não aplicada** |

### Riscos residuais

1. **Crítico (banco):** grants públicos com TRUNCATE ainda no remoto até a migration de hardening ser validada em staging e aplicada com autorização.
2. **Comercial:** preços R$ 14,12 continuam fictícios; não publicar como oficiais.
3. **Operação:** checkout agora bloqueia catálogo provisório; se o Supabase falhar, o cliente não finaliza (comportamento intencional).

---

## Próxima sessão (plano)

Ver seção vigente em `documentacao/PROXIMOS-PASSOS.md` (atualização 05/12/2026).

Ordem sugerida:

1. Smoke pós-deploy (health, homepage, cardápio, checkout bloqueado se remoto falhar).
2. Revalidação read-only do Supabase (grants, policies, migrations).
3. Staging da migration `20261205120000_harden_public_privileges.sql` — **só com autorização**.
4. Validação admin de preço + idempotência em ambiente controlado.
5. Comercial (preços reais, fotos) e checklist de lançamento.

---

## Modelo para sessões futuras

```markdown
## Sessão AAAA-MM-DD (BRT) — título curto

### O que foi feito
- ...

### O que não foi feito
- ...

### Evidências
- ...

### Riscos residuais
- ...
```
