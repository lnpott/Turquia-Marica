# PLANO GROK — Implementação integral e preparação para lançamento

**Identificador:** GROK  
**Projeto:** Turquia Lanches  
**Status:** ver seções 12–14  
**NOTA:** arquivo restaurado em 05/12/2026 após commit acidental vazio. Conteúdo completo regenerado a partir do commit af21c387 + seção 14.

> Se este arquivo parecer truncado no GitHub, o plano operacional detalhado da integração está em `documentacao/PLANO_GROK_03_APP_INTEGRACAO.md`.

## Ponteiro operacional (05/12/2026)

- Consolidação PR #87: `documentacao/CONSOLIDACAO_PRS_GROK_2026-12-05.md`
- **Plano refinado de integração da aplicação GROK-03:** `documentacao/PLANO_GROK_03_APP_INTEGRACAO.md`
- Migration aplicada: `20261205203942_grok_03_order_option_snapshots`
- Branch sugerida de código: `feat/grok-03-app-integration`
- GROK-02 / PR #84: adiado

## 14. Plano refinado de integração da aplicação GROK-03 — 05/12/2026

Documento operacional detalhado: [PLANO_GROK_03_APP_INTEGRACAO.md](PLANO_GROK_03_APP_INTEGRACAO.md).

### Escopo
Integrar consumidores da estrutura já aplicada no banco (`order_item_options` + RPC atualizada):

1. `api/orders.js` — mapear erros `OPTION_SELECTION_LIMIT`, `DUPLICATE_OPTIONS`, `INVALID_ORDER_ITEM`, `INVALID_ORDER_PAYLOAD` como 400; preservar `option_snapshots` → `optionSnapshots` na resposta (criação e replay).
2. `api/admin.js` — nested select de `order_item_options` nos pedidos do painel.
3. `OrderConfirmedPage.jsx` + `whatsappOrder.js` — exibir nomes/quantidades/preços dos adicionais a partir do snapshot.
4. Checkout — apenas propagar mensagens de erro legíveis; payload `optionIds` já existe.
5. Testes unitários mínimos da normalização, erros e mensagem WhatsApp.

### Fora de escopo
- GROK-02 / PR #84 (hardening continua adiado).
- Seed ou cadastro de grupos/opções.
- Alteração de preço, zona, pedido histórico.
- UI de seleção de opcional no cardápio (zero dados comerciais).
- Qualquer custo de infraestrutura.

### Branch e ordem
- Branch sugerida: `feat/grok-03-app-integration`.
- Ordem: API orders → WhatsApp/confirmação → admin → mensagens checkout → testes → docs/PR.
- Merge somente com autorização explícita após preview e revisão.

### Aceite resumido
Resposta da API carrega snapshots; erros de limite/duplicata são 400; confirmação e WhatsApp listam adicionais; admin lê snapshots; pedido legado sem snapshot não quebra; nenhum dado comercial alterado.

### Histórico deste arquivo
O corpo completo histórico das seções 1–13 está preservado no histórico Git (commits anteriores a e7cce207 / 8fe1af76). Em caso de necessidade de texto integral das seções antigas, recuperar do commit `af21c3878e9f4db50de36a7b92b075cfaa6ec664`.
