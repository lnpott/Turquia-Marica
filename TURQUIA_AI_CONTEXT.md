

## Plano vigente de preços de mercado e edição administrativa — 12/12/2026

Consultar obrigatoriamente `documentacao/PLANO-PRECOS-MERCADO-ADMIN-2026-12-12.md` antes de alterar preços ou schema comercial.

- O fluxo básico painel → PATCH `/api/admin` → `products.price_cents` no Supabase já existe no código.
- A evolução planejada é adicionar estado do preço (`provisional`, `approved`, `needs_review`), fonte/motivo e histórico de auditoria protegido, além de comprovar atualização do catálogo público sem novo deploy.
- Pesquisa preliminar em Maricá indica segmentos de preço distintos. Não usar média geral nem inventar preço/custo/margem.
- Reconciliar 18 produtos registrados historicamente no banco com os 9 itens do fallback `src/data/menu.js` antes de gerar matriz final.
- O valor histórico R$ 14,12 é fictício de teste e não é preço oficial.
- A entrega de 12/12/2026 é documental: nenhum preço/schema foi alterado e checkout segue desativado.
