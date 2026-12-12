# Referências de mercado e decisão de preço único — 12/12/2026

**Projeto:** Turquia Lanches — Parque Nanci, Maricá/RJ  
**Natureza:** registro documental de pesquisa exploratória. Não é autorização para alterar preços nem para aplicar valores automaticamente.

## 1. Decisão operacional vigente

A decisão mais recente do responsável pelo projeto é manter **um único preço vigente por produto**.

- Campo financeiro: `public.products.price_cents`.
- Fonte única: Supabase.
- Único fluxo de edição: painel `/admin` → PATCH autenticado `/api/admin` → Supabase.
- Vitrine, sacola e checkout leem o preço atual do catálogo remoto.
- O pedido, quando futuramente habilitado, preserva snapshot do preço no momento da criação.
- Checkout permanece desativado.

Não implementar estados `provisional`, `approved` ou `needs_review`, preços alternativos, aprovação comercial por status, tabela de histórico comercial ou migration para esses recursos. Não duplicar o valor financeiro em outra tabela/campo. A alteração de preço deve continuar sendo simples: um produto, um `price_cents`.

## 2. O que já existe no código

A auditoria do fluxo identificou:

- `src/pages/AdminPage.jsx`: edição de preço em reais e conversão para centavos.
- `api/admin.js`: autenticação por `ADMIN_TOKEN`, validação do valor e atualização de `products.price_cents`.
- `src/services/catalog.js` / `src/hooks/useCatalog.js`: leitura do catálogo remoto.
- `quoteCart`: recálculo da sacola a partir dos dados do catálogo.
- RPC `create_order`: snapshot dos preços no pedido.

A melhoria técnica necessária é manter painel e catálogo sincronizados sem novo deploy e não mostrar preços fictícios quando o Supabase estiver indisponível. Essa implementação está separada na PR #105.

## 3. Pesquisa exploratória em Maricá

Consulta exploratória registrada em 12/12/2026. Os valores são referências públicas observadas em cardápios digitais, sujeitos a promoções, canal, tamanho e disponibilidade. **Não são preços sugeridos ou aprovados para os produtos Turquia.**

| Referência local | Itens publicados | Preços observados | Limite da comparação |
|---|---|---:|---|
| Bambuí Lanches, Ponta Negra | X-bambuí, X-egg, X-tudo, batata e combos | X-bambuí R$ 10,00; X-egg R$ 11,50; X-tudo R$ 15,00; batata R$ 10,00; combos R$ 34–115 | Lanches tradicionais e composições diferentes |
| Elite Burger e Cia, Itaipuaçu | N1 Clássico Burger, N10 Kids, onion rings | N1 promocional R$ 16,99 (listado anteriormente a R$ 22,99); N10 R$ 12,99 (anterior R$ 17,99); onion rings 10 un. R$ 22,99 | Promoções e gramaturas não equivalentes confirmadas |
| Cantina Burger, Itaipuaçu | Burger artesanal 170 g e acompanhamentos | Bacon Supremo 170 g R$ 49,90; Tropical R$ 55,99; Sertão R$ 57,85 | R$ 57,85 é o preço do Sertão, não o mínimo da categoria |
| Garagem da Massas, Mumbuca | Pizza 30 cm e combos | 1 pizza + refrigerante R$ 40,00; 2 pizzas + refrigerante R$ 65,00; 3 pizzas R$ 95,00 | Comparação depende do tamanho e sabor do produto Turquia |

### Fontes registradas

- Bambuí Lanches: https://bambuilanches.ola.click/products
- Elite Burger e Cia: https://app.cardapioweb.com/elite_burguer
- Cantina Burger: https://menu.brendi.com.br/cantina-burger-itaipuacu
- Garagem da Massas: https://garagemdamassas.ola.click/combos

## 4. Limites e uso correto

- Não calcular média geral entre lanches tradicionais, burgers artesanais e pizzas.
- Não inferir custo, margem, gramatura ou composição dos produtos Turquia.
- Não copiar automaticamente os preços observados para o Supabase.
- Não alterar preço de nenhum produto nesta documentação.
- Qualquer preço comercial será informado pelo responsável e registrado individualmente no campo único `price_cents` pelo painel.

## 5. Salvaguardas

- Nenhum preço, produto, pedido ou snapshot foi alterado.
- Nenhum schema ou migration foi criado/aplicado.
- Nenhuma credencial foi lida ou alterada.
- Checkout continua desativado.
- Esta pesquisa é contextual e não cria uma etapa de aprovação ou workflow comercial.

## 6. Estado

- [x] Fluxo atual de edição painel → API → Supabase identificado.
- [x] Referências públicas locais registradas com limites de comparação.
- [x] Correção do preço mínimo da Cantina Burger: Bacon Supremo 170 g a R$ 49,90.
- [x] Escopo atualizado para um preço único por produto.
- [ ] Preços comerciais definitivos fornecidos pela loja.
- [x] Sincronização automática do catálogo implementada e integrada pela PR #105; Quality #332 passou.
- [ ] Validação autenticada do PATCH com token administrativo válido e smoke em Production após liberação da cota Vercel.

