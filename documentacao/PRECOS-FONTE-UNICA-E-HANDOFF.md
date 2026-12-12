

## Revisão de escopo — preços de mercado e auditoria — 12/12/2026

Este documento registra o estado histórico do teste de R$ 14,12 em 29/11/2026. Não usar esse valor como referência atual nem como preço comercial.

A auditoria de código em 12/12/2026 confirmou que a edição básica pelo painel já existe: `AdminPage.jsx` envia PATCH autenticado, `api/admin.js` valida e grava `products.price_cents` no Supabase. A evolução pendente não é criar essa integração do zero, mas acrescentar estados `provisional/approved/needs_review`, fonte/motivo, histórico imutável de alterações, atualização comprovada do catálogo público sem deploy e testes ponta a ponta.

Foi identificada divergência a reconciliar antes da precificação: histórico do banco registra 18 produtos, enquanto `src/data/menu.js` contém 9 itens. Nenhuma carga de preços deve ocorrer antes de comparar IDs, nomes, itens de demonstração e composição real.

Pesquisa preliminar e plano detalhado estão em [PLANO-PRECOS-MERCADO-ADMIN-2026-12-12.md](PLANO-PRECOS-MERCADO-ADMIN-2026-12-12.md). A pesquisa pública encontrou faixas bastante distintas entre lanches tradicionais, burgers artesanais e combos premium; não é tecnicamente correto atribuir um preço por média única. Todos os valores provisórios precisam de composição/tamanho e comparáveis rastreáveis. Nenhum preço foi alterado nesta sessão.
