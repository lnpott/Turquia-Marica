# Próximos passos operacionais — Turquia Lanches

> Atualizado em **29/11/2026 ~17:05 -03**.
> Complementa a seção 10 do `ROADMAP.md` e o `CHECKLIST-LANCAMENTO.md`.
> Preços: ver também `documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md`.

## Status atual (main — 29/11/2026)

| Tema | Situação |
|---|---|
| Código fases 2–8 | Implementado e em produção |
| SPA `/admin` | OK |
| Sanitização env (`cleanEnv`) | OK (PR #63) |
| `POST /api/orders` | **Grava pedidos** (há pedido real no banco) |
| RPC `create_order` | Funcional em produção |
| Fonte de preço | **Supabase (`products.price_cents`)** — site, sacola, checkout e snapshot do pedido |
| Escrita de preço | **Painel `/admin` → PATCH → Supabase** (já implementado) |
| Valores comerciais | Ainda seed/provisório (maioria R$ 29,90; `tabua` em R$ 22,11) |
| `ADMIN_TOKEN` | Fora de escopo neste ciclo (permanece como configurado) |
| Checklist de lançamento | Não assinado |

### Resolvido em 29/11/2026

1. Auditoria do `RPC_FAILED` / `pgCode: null`.
2. Sanitização de env em `orders.js` + classificação de erros.
3. Confirmação de gravação real de pedidos.
4. Confirmação de que o fluxo de preço já é: banco → UI; admin → banco.
5. Inventário dos 18 produtos e preços atuais registrado no handoff de preços.

---

## Sequência a partir de agora

### 1. Preços oficiais (bloqueio comercial — próximo agente)

**Não há acesso de escrita ao Supabase nesta sessão de documentação.**  
O primeiro passo do próximo agente (ou operador com acesso) está em:

→ **`documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md`**

Resumo:

1. Receber lista oficial da loja (id/nome + preço em R$).
2. Confirmar valor da `tabua`.
3. Gravar via `/admin` (preferido) ou SQL/Table Editor — **somente valores confirmados**.
4. Validar site + sacola + pedido de teste (snapshot).
5. Registrar no repo a data da sincronização.

Arquitetura (já pronta, não reimplementar):

- Leitura em todo o site a partir do Supabase.
- Alteração no painel grava no Supabase.
- Pedidos novos usam o preço do banco no momento da RPC.

### 2. Idempotência (rápido)

Repetir POST com a mesma `idempotencyKey` → `200` + `replay: true`, sem linha duplicada.

### 3. Comercial restante (loja)

| Item | Ação |
|---|---|
| Fotos | Preencher `image_url` |
| Opcionais | Só após nomes e preços oficiais (D2) |
| Zonas/taxas | Conferir `delivery_zones` |
| Treino operador | Painel + WhatsApp |

### 4. Lançamento

Assinar `CHECKLIST-LANCAMENTO.md` após preços oficiais + pedido de validação em produção.

---

## Critério de “pronto para operação real”

- [x] `/admin` autenticando
- [x] Sanitização de env e pedidos gravando
- [x] Fluxo de preço: fonte única Supabase + admin grava no banco
- [ ] Preços oficiais no banco (handoff acima)
- [ ] Idempotência validada com retry
- [ ] Checklist assinado
- [ ] Operador treinado

**Nota:** `ADMIN_TOKEN` (força do segredo) fica **fora** do plano atual, por decisão explícita.

---

## Referências

- `documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md` — inventário + passo a passo do próximo agente
- `ROADMAP.md`
- `GUIA.md`
- `documentacao/CHECKLIST-LANCAMENTO.md`
- `documentacao/OPERACAO-ADMIN.md`
