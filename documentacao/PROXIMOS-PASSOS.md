# Próximos passos operacionais — Turquia Lanches

> Atualizado em **29/11/2026 ~17:00 -03**.
> Complementa a seção 10 do `ROADMAP.md` e o `CHECKLIST-LANCAMENTO.md`.
> Este documento é a sequência de execução prática para sair do estado atual e chegar em operação real.

## Status atual (main @ 2e60bef — 29/11/2026)

| Tema | Situação |
|---|---|
| Código fases 2–8 | Implementado e em produção |
| SPA `/admin` e rewrites | OK em produção |
| Sanitização BOM + cleanEnv | OK — `api/lib/cleanEnv.js` usado em `orders.js` e `admin.js` (PR #63) |
| `ADMIN_TOKEN` na Vercel | Configurado (valor **temporário simples** `turquia2026`) |
| Painel `/admin` autentica e lista | OK — lista pedidos + produtos |
| RPC `create_order` | **Confirmada e funcional** em produção |
| `POST /api/orders` | **Grava pedidos de verdade** (há pedido real #3 no banco) |
| Idempotência | Código pronto; validar com retry explícito |
| Cardápio / preços | Ainda seed/provisório (maioria R$ 29,90; `tabua` em R$ 22,11) |
| Checklist de lançamento | Não assinado |
| Aceite comercial da loja | Pendente (preços, fotos, zonas, treino) |

### O que foi resolvido em 29/11/2026

1. Auditoria somente-leitura (Supabase + Vercel + pedidos) identificou `RPC_FAILED` com `pgCode: null`.
2. Causa raiz: `api/orders.js` lia env vars sem sanitização de BOM (diferente de `admin.js`).
3. Correção aplicada e merged (PR #63 / `2e60bef`): `cleanEnv` centralizado + classificação de erros (`SERVER_CONFIG`, `SUPABASE_UNREACHABLE`, etc.).
4. `POST /api/orders` passou a responder com validação de payload e **gravar pedidos**.
5. Pedido real #3 existe no banco (status `pending`).
6. `ADMIN_TOKEN` ajustado para valor simples temporário (`turquia2026`) e validado.

---

## Sequência de execução a partir de agora

### A. Segurança do painel (ainda pendente)

1. Gerar token forte (≥32 caracteres aleatórios) quando for para operação real.
2. Atualizar `ADMIN_TOKEN` na Vercel (Production, Preview, Development).
3. Redeploy.
4. Confirmar 401 com token antigo e 200 com o novo.

**Aceite:** valor temporário `turquia2026` fora de produção definitiva.

---

### B. Preços oficiais (próximo bloqueio comercial) — plano detalhado

**Objetivo:** sair do seed/provisório e ter um único preço oficial em todo o fluxo (site, sacola, checkout, admin, pedidos).

#### Princípios

- Autoridade de preço = **banco (Supabase)**.
- Frontend e sacola **nunca** confiam em preço local; sempre recalculam via catálogo atual.
- `/admin` já permite PATCH de `price_cents` em produtos.
- Não inventar preços. Só aplicar o que a loja confirmar.

#### Passos recomendados

1. **Inventário atual (já conhecido)**
   - Maioria dos produtos no seed: `2990` (R$ 29,90).
   - `tabua` (Tábua Mista): `2211` (R$ 22,11) — divergente, provavelmente edição de teste.
   - Fallback local (`menu.js`) também usa R$ 29,90 com aviso de provisório.

2. **Coleta com a loja**
   - Lista completa de produtos ativos + preço oficial em reais.
   - Confirmar se `tabua` deve voltar para o valor padrão ou ficar em outro valor.
   - Definir se haverá preços diferentes por tamanho/opcional (ainda não há `product_options` cadastradas).

3. **Aplicação via painel `/admin` (preferido)**
   - Entrar em `/admin` com o token atual.
   - Para cada produto: editar `price_cents` (valor em centavos).
   - Conferir que a lista de produtos no painel reflete a alteração imediatamente.
   - Alternativa: Supabase Dashboard → Table Editor → `products` (mesmo efeito).

4. **Impacto no site / sacola / checkout**
   - `useCatalog` lê do Supabase → cardápio atualiza sozinho.
   - Sacola usa `quoteCart` com o catálogo atual → totais recalculam.
   - Checkout e `create_order` usam preço do banco na hora da gravação (snapshot).
   - Pedidos **já gravados** mantêm o preço snapshot da época (correto).
   - Se ainda existir fallback para `menu.js`, o aviso de “preço provisório” deve sumir quando o catálogo remoto tiver preços oficiais e fotos (ou quando a regra de fallback for ajustada).

5. **Validação**
   - Abrir o site em produção → cardápio mostra os novos preços.
   - Adicionar itens na sacola → subtotal confere.
   - Finalizar um pedido de teste → `order_items.unit_price_cents` = preço oficial do momento.
   - No `/admin`, o pedido de teste aparece com o total correto.

6. **Limpeza posterior (opcional)**
   - Remover ou reduzir o fallback de preço hardcoded em `menu.js` quando não for mais necessário.
   - Documentar na UI (se quiser) que os preços são os oficiais da loja.

**Aceite da etapa de preços:**
- Todos os produtos ativos no Supabase com `price_cents` confirmado pela loja.
- Site, sacola e checkout exibem e cobram esses valores.
- Novos pedidos gravam snapshot com o preço oficial.
- Aviso de “preço provisório” não aparece indevidamente.

---

### C. Teste de idempotência e robustez (rápido)

1. Fazer um pedido de teste com `idempotencyKey` conhecido.
2. Repetir o mesmo POST → deve retornar `200` + `replay: true` sem duplicar linha.
3. Confirmar no `/admin` e no banco.

---

### D. Melhorias do painel (quando preços estiverem estáveis)

Prioridade sugerida:

1. Feedback visual ao mudar status de pedido / preço.
2. Filtro ou abas por status de pedido.
3. Botão “Atualizar” mais evidente.
4. Edição de status de produto (`active` / indisponível).
5. Mensagem clara quando não há pedidos.

---

### E. Comercial restante (depende da loja)

| Item | Ação | Responsável |
|---|---|---|
| Preços reais | Conforme plano da seção B | Loja + técnico |
| Fotos | Preencher `image_url` dos produtos | Loja |
| Zonas e taxas | Conferir `delivery_zones` | Loja |
| Texto operacional WhatsApp | Revisar | Loja |
| Treino do operador | WhatsApp + status no painel | Loja |

---

### F. Lançamento

1. Percorrer e assinar `documentacao/CHECKLIST-LANCAMENTO.md`.
2. Pedido real de validação em produção.
3. Pedido visível no `/admin` e no WhatsApp da loja.
4. Rollback conhecido (redeploy do SHA anterior).
5. Monitorar falhas de `POST /api/orders`.

---

## Critério de “pronto para operação real” (atualizado 29/11)

- [x] `/admin` acessível e autenticando em produção
- [x] Correções de Bearer, BOM e sanitização de env
- [x] RPC `create_order` aplicada e funcional
- [x] Pedido de teste gravado e visível no Supabase + `/admin`
- [ ] `ADMIN_TOKEN` forte (sair de `turquia2026`)
- [ ] Idempotência validada com retry explícito
- [ ] Preços reais publicados (saiu do provisório / seed)
- [ ] Checklist de lançamento assinado pela loja e pelo técnico
- [ ] Operador treinado no fluxo

---

## Referências

- `ROADMAP.md` — seção 10
- `GUIA.md` — estado do código
- `documentacao/CHECKLIST-LANCAMENTO.md`
- `documentacao/OPERACAO-ADMIN.md`
- `documentacao/DECISOES-PENDENTES.md`
- `documentacao/AUDITORIA-2026-11-29-SUPABASE-PEDIDOS.md` (registro da auditoria)
- `documentacao/PLANO-CORRECAO-AUDITORIA-2026-11-29.md`
