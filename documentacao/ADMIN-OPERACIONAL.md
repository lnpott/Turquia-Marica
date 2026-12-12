# Painel administrativo: escopo e validação

Data: 12/12/2026

## Objetivo

Consolidar o painel `/admin` para que as operações já existentes de consulta de pedidos, atualização de status, consulta de produtos, atualização de preço e disponibilidade tenham comportamento consistente, feedback claro e validação automatizada.

## Alterações desta entrega

- Token administrativo mantido somente em memória no componente; removido o armazenamento em `sessionStorage`.
- Requisições administrativas usam `cache: no-store`.
- Respostas HTTP são interpretadas centralmente; HTTP 401 encerra a sessão local e limpa os dados carregados.
- Atualização de preço valida formato decimal, duas casas, faixa de 0 a R$ 10.000,00 e converte para centavos antes do PATCH.
- Atualizações de preço, disponibilidade e status de pedido só alteram a interface após confirmação positiva da API.
- Erros e confirmações aparecem na própria tela, sem depender de `alert()`.
- Produtos podem ser pesquisados e ter disponibilidade alterada entre ativo, esgotado e oculto.
- Pedidos podem ser pesquisados por número, cliente, telefone ou endereço e filtrados por status.
- Detalhes do pedido incluem endereço, referência, forma de pagamento, troco, observações, itens e opcionais.
- Pedidos e produtos são atualizados manualmente e o painel consulta atualizações a cada 30 segundos enquanto a aba está visível.

## Limites preservados

- `products.price_cents` permanece a fonte única de preço.
- Nenhum preço, produto, pedido, categoria, zona ou opção foi alterado no banco durante esta implementação.
- Nenhuma credencial foi lida, registrada ou alterada.
- O checkout permanece desativado.
- O endpoint continua protegido por `ADMIN_TOKEN` no servidor e usa `SUPABASE_SERVICE_ROLE_KEY` exclusivamente server-side.
- A API continua permitindo apenas as operações já previstas: PATCH de `price_cents` ou `status` em produto e PATCH de `status` em pedido.

## Testes adicionados

`tests/admin-page.test.jsx` cobre:
- login com token sem persistência em storage;
- envio autenticado e sem cache;
- atualização de preço e disponibilidade;
- atualização do status de pedido somente após confirmação da API;
- rejeição de token inválido.

## Validação pendente

- Executar `npm run check` no CI da PR.
- Validar manualmente o fluxo autenticado com credencial legítima em ambiente seguro.
- Confirmar persistência no Supabase e atualização da vitrine após PATCH real controlado. Não usar preços comerciais reais como dados de teste.
- Confirmar no navegador a experiência desktop/mobile.

## Fora do escopo desta entrega

O painel ainda não oferece CRUD de categorias, grupos/opções, zonas de entrega, criação de produtos ou edição dos dados cadastrais do produto. Essas áreas exigem telas e validações de negócio próprias, além de uma autorização específica para operações que alterem a configuração comercial.
