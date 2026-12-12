# Implementação — catálogo com preço único e sincronização

**Data:** 12/12/2026 (BRT)  
**Branch:** `fix/catalog-sync-single-price-2026-12-12`  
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
- `GUIA.md`

## Testes planejados nesta alteração

- Catálogo remoto indisponível: lista vazia, sem preço local e sem confirmação remota.
- Catálogo remoto disponível: exibe o preço recebido do Supabase.
- Evento emitido após salvar no painel: atualiza o preço da vitrine aberta.
- Executar `npm run check` e E2E via CI/Preview antes de integrar.

## Salvaguardas

- Nenhum preço, produto, categoria, pedido ou snapshot foi alterado no Supabase.
- Nenhuma migration ou publicação Realtime foi aplicada.
- Nenhuma credencial foi lida ou alterada.
- Checkout permanece desativado.
- PR #104, que trata de documentação de gestão comercial, não foi modificada por esta implementação.
