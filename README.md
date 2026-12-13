# Turquia Lanches

Site institucional, catálogo digital e fluxo de pedidos da Turquia Lanches, em Parque Nanci, Maricá/RJ.

**Produção:** https://turquia-marica.vercel.app/

## Estado técnico revalidado — 13/12/2026

- GitHub main: 81bf65e80b96d43e8f70e0e32d1161db3941d4a9. PR #115 integrada.
- Vercel Production: deployment dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy READY no mesmo commit, Node 22.x, região gru1.
- Supabase turquia-lanches: ACTIVE_HEALTHY, PostgreSQL 17.12.
- Migrations: 11 versões no ledger remoto correspondem aos 11 arquivos em supabase/migrations.
- Dados atuais: 18 produtos, 5 categorias, 3 zonas de entrega, 1 pedido histórico.
- Todos os 18 produtos estão em R$ 14,12 (1412 centavos), valor de teste, não comercial.
- Checkout Production permanece bloqueado pelos dois gates: VITE_CHECKOUT_ENABLED=false e CHECKOUT_ENABLED=false.
- Issue #114 permanece aberta; o escopo administrativo completo ainda não foi entregue.
- A auditoria cruzada e a sequência de trabalho estão em documentacao/TURQUIA-ALIGNMENT.md.

Production READY, migrations alinhadas ou CI verde não provam integração funcional ponta a ponta nem aceite comercial.

## O que já existe no código

- Aplicação React/Vite com home, catálogo, sacola, checkout, confirmação e /admin.
- Catálogo remoto Supabase como fonte de produtos e preços; imagens locais apenas complementam a apresentação.
- Bloqueio do checkout quando o catálogo remoto não está confirmado ou os gates estão desligados.
- API server-side de pedidos com validação e RPC create_order.
- Painel administrativo protegido por token server-side para consulta de pedidos/produtos, alteração de preço/disponibilidade e status de pedido.
- Testes unitários e Playwright E2E configurados.

O painel atual não oferece CRUD de categorias, cadastro completo de produtos, opcionais, zonas/taxas, horários, paginação de histórico nem auditoria durável de alterações.

## Documentação oficial

| Arquivo | Responsabilidade |
|---|---|
| [PRODUTO.md](PRODUTO.md) | Conceito, escopo e princípios invioláveis |
| [ROADMAP.md](ROADMAP.md) | Estado atual e prioridades |
| [TURQUIA_AI_CONTEXT.md](TURQUIA_AI_CONTEXT.md) | Handoff obrigatório para agentes |
| [documentacao/TURQUIA-ALIGNMENT.md](documentacao/TURQUIA-ALIGNMENT.md) | Auditoria cruzada, evidências, gates e protocolo multi-IA |
| [documentacao/REGISTRO-OPERACIONAL.md](documentacao/REGISTRO-OPERACIONAL.md) | Histórico do que foi e não foi executado |
| [AGENTS.md](AGENTS.md) | Regras globais para agentes |
| [documentacao/ADMIN-OPERACIONAL.md](documentacao/ADMIN-OPERACIONAL.md) | Escopo implementado e limites atuais do admin |
| [documentacao/CHECKLIST-LANCAMENTO.md](documentacao/CHECKLIST-LANCAMENTO.md) | Gates técnicos e comerciais para lançamento |
| [documentacao/DECISOES-PENDENTES.md](documentacao/DECISOES-PENDENTES.md) | Decisões que dependem da loja |

## Salvaguardas

1. Supabase é obrigatório para catálogo, preços, zonas e pedidos.
2. products.price_cents é a fonte única de preço.
3. Não publicar valores de teste como comerciais.
4. Não alterar pedidos históricos ou dados comerciais sem autorização.
5. Não criar pedidos de teste sem isolamento de Preview comprovado.
6. Não expor SUPABASE_SERVICE_ROLE_KEY, ADMIN_TOKEN ou outros segredos.
7. Não executar reset, drop, truncate ou reparo de migrations sem diagnóstico e autorização específica.
8. Não contratar recursos pagos nem fazer upgrade sem autorização explícita.

## Comandos

```bash
npm install
npm run dev
npm run lint
npm run test
npm run build
npm run check
npm run test:e2e
```
