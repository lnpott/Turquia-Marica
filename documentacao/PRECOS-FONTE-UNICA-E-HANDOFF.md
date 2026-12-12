# Preços — fonte única Supabase + handoff operacional

> Atualizado em **29/11/2026** após aplicação dos valores fictícios de teste.
> Complementa `PROXIMOS-PASSOS.md` e o `ROADMAP.md`.

## Objetivo desta etapa

Os valores comerciais oficiais ainda não foram definidos. Para permitir testar o fluxo completo de edição pelo painel, todos os produtos ativos receberam temporariamente o mesmo valor fictício: **R$ 14,12**.

Esse valor **não é preço comercial aprovado** e deve ser substituído pela loja após a validação do acesso e da edição no `/admin`.

## Arquitetura confirmada

```
Supabase · products.price_cents   ←── fonte única de verdade
        │
        ├─► Cardápio do site     (useCatalog / leitura do catálogo)
        ├─► Sacola               (quoteCart recalcula a partir do catálogo atual)
        ├─► Checkout             (mesma fonte)
        ├─► POST /api/orders     (RPC create_order grava snapshot unit_price_cents)
        │
        └─◄─ Painel /admin
              PATCH /api/admin { entity: "product", id, updates: { price_cents } }
              → atualiza a linha em products no Supabase
```

Regras:

1. O navegador nunca é autoridade de preço.
2. A alteração no painel grava em `products.price_cents` no Supabase.
3. Site, sacola e checkout refletem o valor do banco na próxima leitura do catálogo.
4. Pedidos já gravados mantêm o snapshot de preço da época; não reescrever histórico.
5. `ADMIN_TOKEN` permanece como está e fora do escopo desta etapa.

## Estado atual dos preços de teste

Verificação direta em `public.products` em **29/11/2026**:

- **18 produtos ativos** encontrados.
- **18 produtos atualizados** para `price_cents = 1412` (R$ 14,12).
- A Tábua Mista (`tabua`) também está em R$ 14,12.
- O valor é exclusivamente fictício, para teste técnico do fluxo de sincronização.

| id | produto | preço de teste |
|---|---|---:|
| baca | Baca Burger | R$ 14,12 |
| combo-1 | Combo Turquia Especial | R$ 14,12 |
| combo-2 | Combo Família | R$ 14,12 |
| combo-3 | Combo Duplo Smash | R$ 14,12 |
| tabua | Tábua Mista | R$ 14,12 |
| tabucama | Tábua Cama | R$ 14,12 |
| batata | Porção de Batata | R$ 14,12 |
| cebola | Rings de Cebola | R$ 14,12 |
| passa | Passa Burger | R$ 14,12 |
| lanche-1 | X-Burguer Clássico | R$ 14,12 |
| lanche-2 | X-Bacon Crocante | R$ 14,12 |
| lanche-3 | X-Salada Especial | R$ 14,12 |
| pizza | Pizza Teste | R$ 14,12 |
| x-turquia | X-Turquia | R$ 14,12 |
| porcao-1 | Batata Rústica com Alecrim | R$ 14,12 |
| porcao-2 | Anéis de Cebola Empanados | R$ 14,12 |
| porcao-3 | Frango Crocante em Tiras | R$ 14,12 |
| pidoce | Pi Doce | R$ 14,12 |

## Próximos passos

1. Acessar [https://turquia-marica.vercel.app/admin](https://turquia-marica.vercel.app/admin) e testar a edição de preço de um produto.
2. Salvar um valor de teste diferente e conferir se o painel apresenta o valor atualizado.
3. Abrir o cardápio e fazer uma atualização completa da página; conferir o preço do produto alterado.
4. Adicionar o produto à sacola e conferir subtotal e total.
5. Quando a loja fornecer os preços comerciais definitivos, editar os 18 produtos pelo painel `/admin`. Cada valor deve ser informado em reais e gravado em centavos.
6. Conferir no Supabase se os valores de `products.price_cents` correspondem ao que foi definido no painel.

## Validação de pedidos

A RPC `create_order` registra o preço vigente no banco em `order_items.unit_price_cents`. Um pedido real de teste em produção só deve ser criado com autorização operacional, pois pode gerar efeitos comerciais. Não usar pedidos antigos para validar preços novos.

## Restrições desta etapa

- Não tratar R$ 14,12 como preço oficial.
- Não alterar `ADMIN_TOKEN`.
- Não reescrever pedidos antigos.
- Não remover o fallback `src/data/menu.js` sem evidência de que o catálogo remoto está estável e completo.
- Não cadastrar `product_options` sem nomes e preços definidos.
- Não executar `supabase db push`, repair migrations ou mudanças de schema para esta tarefa.

## Critério de conclusão dos testes

- [x] 18 produtos ativos identificados no banco.
- [x] 18 produtos ativos com valor fictício de R$ 14,12.
- [ ] Edição de preço validada pelo painel `/admin`.
- [ ] Cardápio e sacola conferidos após a edição.
- [ ] Preços comerciais definitivos fornecidos pela loja e aplicados.
- [ ] Sincronização final documentada.

## Referências de código

- Escrita: `src/pages/AdminPage.jsx` (`handleUpdateProductPrice`) → `api/admin.js` (PATCH product)
- Leitura do catálogo: `src/services/catalog.js` / `useCatalog`
- Recálculo da sacola: `quoteCart`
- Snapshot no pedido: RPC `create_order`


## Revisão de escopo — preços de mercado e auditoria — 12/12/2026

Este documento registra o estado histórico do teste de R$ 14,12 em 29/11/2026. Não usar esse valor como referência atual nem como preço comercial.

A auditoria de código em 12/12/2026 confirmou que a edição básica pelo painel já existe: `AdminPage.jsx` envia PATCH autenticado, `api/admin.js` valida e grava `products.price_cents` no Supabase. A evolução pendente não é criar essa integração do zero, mas acrescentar estados `provisional/approved/needs_review`, fonte/motivo, histórico imutável de alterações, atualização comprovada do catálogo público sem deploy e testes ponta a ponta.

Foi identificada divergência a reconciliar antes da precificação: histórico do banco registra 18 produtos, enquanto `src/data/menu.js` contém 9 itens. Nenhuma carga de preços deve ocorrer antes de comparar IDs, nomes, itens de demonstração e composição real.

Pesquisa preliminar e plano detalhado estão em [PLANO-PRECOS-MERCADO-ADMIN-2026-12-12.md](PLANO-PRECOS-MERCADO-ADMIN-2026-12-12.md). A pesquisa pública encontrou faixas bastante distintas entre lanches tradicionais, burgers artesanais e combos premium; não é tecnicamente correto atribuir um preço por média única. Todos os valores provisórios precisam de composição/tamanho e comparáveis rastreáveis. Nenhum preço foi alterado nesta sessão.
