# PLANO GROK — Implementação integral e preparação para lançamento

**Identificador:** GROK  
**Projeto:** Turquia Lanches  
**Status:** ver seções 12–14 e atualização de execução 06/12/2026  
**NOTA:** arquivo restaurado em 05/12/2026 após commit acidental vazio. Conteúdo completo regenerado a partir do commit af21c387 + seção 14.

> Se este arquivo parecer truncado no GitHub, o plano operacional detalhado da integração está em `documentacao/PLANO_GROK_03_APP_INTEGRACAO.md`.

## Ponteiro operacional (06/12/2026)

- Consolidação PR #87: `documentacao/CONSOLIDACAO_PRS_GROK_2026-12-05.md`
- **Plano refinado de integração da aplicação GROK-03:** `documentacao/PLANO_GROK_03_APP_INTEGRACAO.md`
- Migration aplicada: `20261205203942_grok_03_order_option_snapshots`
- Branch executada de código: `fix/grok-audit-remediation-2026-12-06` (PR #88)
- GROK-02: hardening aplicado pela migration 20261206192526; default ACL de supabase_admin permanece pendente de acesso administrativo.
- PR #88: integração GROK-03 + hardening, merged por squash em `fe6611d`; deploy de produção READY.

## 14. Plano refinado de integração da aplicação GROK-03 — atualizado em 06/12/2026

Documento operacional detalhado: [PLANO_GROK_03_APP_INTEGRACAO.md](PLANO_GROK_03_APP_INTEGRACAO.md).

### Escopo
Integrar consumidores da estrutura já aplicada no banco (`order_item_options` + RPC atualizada):

1. `api/orders.js` — mapear erros `OPTION_SELECTION_LIMIT`, `DUPLICATE_OPTIONS`, `INVALID_ORDER_ITEM`, `INVALID_ORDER_PAYLOAD` como 400; preservar `option_snapshots` → `optionSnapshots` na resposta (criação e replay).
2. `api/admin.js` — nested select de `order_item_options` nos pedidos do painel.
3. `OrderConfirmedPage.jsx` + `whatsappOrder.js` — exibir nomes/quantidades/preços dos adicionais a partir do snapshot.
4. Checkout — apenas propagar mensagens de erro legíveis; payload `optionIds` já existe.
5. Testes unitários mínimos da normalização, erros e mensagem WhatsApp.

### Fora de escopo
- Seed ou cadastro de grupos/opções.
- Alteração de preço, zona, pedido histórico.
- UI de seleção de opcional no cardápio (zero dados comerciais).
- Qualquer custo de infraestrutura.

### Branch e ordem
- Branch executada: `fix/grok-audit-remediation-2026-12-06` (PR #88).
- Ordem: API orders → WhatsApp/confirmação → admin → mensagens checkout → testes → docs/PR.
- Merge somente com autorização explícita após preview e revisão.

### Aceite resumido
Resposta da API carrega snapshots; erros de limite/duplicata são 400; confirmação e WhatsApp listam adicionais; admin lê snapshots; pedido legado sem snapshot não quebra; nenhum dado comercial alterado.

### Histórico deste arquivo
O corpo completo histórico das seções 1–13 está preservado no histórico Git (commits anteriores a e7cce207 / 8fe1af76). Em caso de necessidade de texto integral das seções antigas, recuperar do commit `af21c3878e9f4db50de36a7b92b075cfaa6ec664`.


### Execução registrada em 06/12/2026
A integração de snapshots foi implementada na API, painel admin, confirmação e WhatsApp. Os testes unitários e E2E passaram no CI #248. O hardening foi aplicado na migration 20261206192526_grok_audit_hardening_20261206160000; a verificação pós-aplicação confirmou revogação de privilégios públicos de escrita/TRUNCATE, policies de catálogo ativo, search_path fixo e índice da FK. O default ACL de supabase_admin permanece pendente por falta de membership/sessão administrativa. A documentação detalhada está em documentacao/AUDITORIA-EXECUCAO-GROK-2026-12-06.md.


### Fechamento de 06/12/2026
PR #88 merged e publicado em produção. Evidências e limitações remanescentes: `documentacao/AUDITORIA-EXECUCAO-GROK-2026-12-06.md`.
