# Implementação — catálogo com preço único e sincronização

**Data:** 12/12/2026 (BRT)  
**Branch de origem:** `fix/catalog-sync-single-price-2026-12-12`  
**Merge:** PR #105, squash commit `7a8e96f2cf00cc587e064f09d9214d934deb5f02`  
**Escopo:** frontend, painel administrativo e leitura do Supabase. Um único preço vigente por produto.

## Decisões aplicadas

- `products.price_cents` permanece como única fonte de preço.
- `src/data/menu.js` não fornece mais produtos nem preços de contingência. Suas imagens continuam disponíveis como complemento visual quando o ID corresponder.
- Falha, timeout ou catálogo remoto sem produtos não exibem preço fictício. O catálogo assume estado `unavailable`, sem confirmação remota, e o checkout permanece bloqueado.
- O frontend atualiza o catálogo a cada 15 segundos com a aba visível, ao retornar o foco/visibilidade e após o painel salvar um preço.
- O painel usa a resposta do PATCH para atualizar o próprio produto e dispara o evento `turquia:catalog-updated`; não depende de novo deploy para refletir preços.
- Não foi habilitado Supabase Realtime: a publicação `supabase_realtime` não inclui `products` nem `categories`. A sincronização por consulta periódica evita mudança de schema/publication nesta etapa.

## Arquivos alterados

- `src/hooks/useCatalog.js`
- `src/pages/AdminPage.jsx`
- `src/components/menu/MenuSection.jsx`
- `src/pages/CartPage.jsx`
- `tests/use-catalog.test.jsx`
- `tests/business-info.test.jsx`
- `tests/e2e/site.spec.js`
- `README.md`, `GUIA.md`, `TURQUIA_AI_CONTEXT.md`
- `documentacao/OPERACAO-ADMIN.md`, `documentacao/PLANO-IMPLANTACAO-CATALOGO-PEDIDOS.md`

## Testes executados

- Catálogo remoto indisponível: lista vazia, sem preço local e sem confirmação remota.
- Catálogo remoto disponível: exibe o preço recebido do Supabase.
- Evento emitido após salvar no painel: atualiza o preço da vitrine aberta.
- GitHub Actions Quality #332: sucesso em `npm run check` e `npm run test:e2e` no commit pré-merge `0220888187475b5ca3fa793972c80da5fb1225b2`.

## Estado pós-merge

- PR #105 integrada à `main` por squash.
- PR #104 fechada como supersedida; conteúdo documental incorporado à PR #105.
- Vercel Production ainda não recebeu este commit: deployment automático bloqueado pelo limite diário de deployments do plano Hobby. A versão publicada observada continua no commit `6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7`.
- Não declarar a alteração publicada até existir deployment Production READY e smoke test no commit integrado.

## Salvaguardas

- Nenhum preço, produto, categoria, pedido ou snapshot foi alterado no Supabase.
- Nenhuma migration ou publicação Realtime foi aplicada.
- Nenhuma credencial foi lida ou alterada.
- Checkout permanece desativado.
- PR #104 foi encerrada como supersedida; sua pesquisa de mercado e documentação corrigida foram incorporadas nesta entrega, sem criar workflow de aprovação ou alterar preços.
