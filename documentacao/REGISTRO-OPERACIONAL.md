

## Sessão 12/12/2026 — planejamento de preços de mercado e auditoria do painel

### O que foi feito

1. Auditados `src/pages/AdminPage.jsx` e `api/admin.js`: a edição básica de preço já está implementada. O painel envia PATCH autenticado e o backend valida centavos e atualiza `products.price_cents` no Supabase.
2. Confirmada a necessidade de evoluir o fluxo com estados de preço provisório/aprovado/pendente, fonte/motivo e histórico de auditoria imutável.
3. Identificada divergência de escopo: o histórico do banco registra 18 produtos, enquanto `src/data/menu.js` contém 9 produtos. A matriz precisa reconciliar os registros antes da precificação.
4. Pesquisa exploratória de cardápios públicos de Maricá: Bambuí Lanches, Elite Burger e Cia, Cantina Burger e Garagem da Massas. Os valores e limites de comparabilidade estão documentados no plano dedicado.
5. Criado `documentacao/PLANO-PRECOS-MERCADO-ADMIN-2026-12-12.md`, com arquitetura, fases, critérios de aceite, fontes e salvaguardas.
6. Atualizados este registro, `PRECOS-FONTE-UNICA-E-HANDOFF.md` e `TURQUIA_AI_CONTEXT.md` na branch `docs/market-pricing-admin-plan-2026-12-12`.

### O que não foi feito

- Nenhum preço ou produto foi alterado no Supabase.
- Nenhuma migration/DDL foi aplicada.
- Nenhuma alteração de frontend/API foi implementada nesta entrega documental.
- Nenhum pedido foi criado ou alterado.
- Nenhum secret foi lido ou alterado.
- Checkout permanece desativado.

### Próximos passos

1. Reconciliar os 18 produtos do banco com os 9 itens do fallback e identificar itens de demonstração.
2. Completar composição, peso/tamanho e custo quando a loja fornecer esses dados.
3. Produzir matriz comparativa por item, com pelo menos dois comparáveis locais quando houver.
4. Implementar migration de metadados e histórico protegido, API PATCH validada e interface de revisão/aprovação.
5. Testar edição real com token administrativo autorizado, conferindo Supabase e catálogo público sem deploy.
6. Manter checkout bloqueado até aceite comercial explícito.

**Base auditada:** `main` em `6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7`. **Commit documental inicial:** `b2658cd2e5e1d49563b4c8ed0dff1b62c79d51c8`.
