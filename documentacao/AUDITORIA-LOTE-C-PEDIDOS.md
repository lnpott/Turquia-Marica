# Lote C: integridade do payload de pedidos

## Escopo revisado
- `api/orders.js`, `api/lib/orderPayload.js`, `tests/order-payload.test.js` e RPC `public.create_order(jsonb)` no script SQL consolidado.
- Preço e taxa de entrega são calculados no servidor/banco, não aceitos do cliente.

## Correções neste lote
- Rejeita IDs de opcionais repetidos dentro de um item, prevenindo contagem duplicada de um mesmo opcional enviado pelo payload.
- Limita observações a 500 caracteres e campo de troco a 40 caracteres no payload HTTP.
- Testes de payload para os casos novos.

## Findings que permanecem para uma etapa SQL específica
- A RPC valida que os opcionais estejam ativos e pertençam ao produto, mas o código SQL revisado não valida limites de seleção `min_selection/max_selection` dos grupos.
- A RPC não parece impedir seleção múltipla de opções incompatíveis dentro de um grupo; isso depende do modelo atual de dados.
- Caminho de concorrência/idempotência: a exceção `unique_violation` de replay retorna `items: []`, enquanto o replay anterior por consulta retorna snapshots; resposta inconsistente.
- O payload HTTP e SQL devem permanecer em validação dupla; validação do cliente/API não substitui as regras transacionais SQL.

## Divergência documental/comercial
- `documentacao/PROXIMOS-PASSOS.md` menciona 18 produtos e valores de teste de R$ 14,12, enquanto o seed/versionamento consultado no Git apresenta 9 produtos de referência. Isso não confirma a quantidade nem os valores atualmente no banco remoto. Requer reconciliar a documentação com uma consulta read-only ao banco e decisão da loja, sem sobrescrever preços.

## Limites de execução
- Nenhum pedido de teste foi criado.
- Nenhuma alteração no banco Supabase remoto.
- CI completo pendente.
