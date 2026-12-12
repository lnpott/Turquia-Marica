# Plano de preços de mercado e gestão administrativa — 12/12/2026

**Projeto:** Turquia Lanches — Parque Nanci, Maricá/RJ  
**Branch de documentação:** `docs/market-pricing-admin-plan-2026-12-12`  
**Base:** `main` em `6a3ebeeed90d4f0363cbdbff66feccaf40e9b0f7`  
**Natureza desta entrega:** planejamento e auditoria documental. Nenhuma alteração de preço, schema, migration ou configuração remota foi executada.

## 1. Objetivo

Substituir os valores técnicos/fictícios por uma tabela inicial de preços de referência compatíveis com o mercado local, sem apresentá-los como preços oficiais aprovados pela loja. Os valores serão provisórios, editáveis no painel `/admin` e persistidos no Supabase. A alteração aprovada no painel deverá ser refletida no catálogo público e nos cálculos do carrinho, sem depender de nova publicação do site.

A implementação deve preservar a regra atual: o Supabase é a fonte única de verdade para preços; o navegador nunca define valores financeiros; o checkout permanece desativado até aprovação comercial e liberação técnica explícita.

## 2. Auditoria do que já existe

### 2.1 Capacidade já implementada

A auditoria do código em `main` identificou que o fluxo básico de edição já existe:

- `src/pages/AdminPage.jsx`: lista produtos retornados pelo backend e permite editar preço em reais.
- O painel converte reais para centavos e envia `PATCH /api/admin` com `entity: "product"`, ID e `price_cents`.
- `api/admin.js`: autentica por `ADMIN_TOKEN`, valida preço inteiro em centavos (limite atual de R$ 10.000,00) e atualiza a linha em `public.products`.
- O catálogo público lê os produtos do Supabase; o carrinho recalcula valores a partir dos dados do catálogo.
- A RPC de pedidos salva snapshots de preço nos itens, evitando que alterações futuras reescrevam pedidos históricos.

**Conclusão:** não é necessário inventar um segundo sistema de preço. A base da edição painel → API → Supabase já existe. A evolução necessária é dar contexto comercial ao preço, registrar auditoria, distinguir provisório/aprovado, melhorar a atualização da interface pública e provar o fluxo ponta a ponta.

### 2.2 Lacunas identificadas

1. O painel apresenta o preço, mas não sinaliza se é provisório ou aprovado.
2. O PATCH atual altera `price_cents`, sem registrar histórico imutável de valor anterior/novo, motivo ou origem.
3. A autenticação usa um único `ADMIN_TOKEN`; portanto, o sistema atual não consegue identificar nominalmente qual pessoa fez a alteração. A auditoria deve registrar `admin_api`/ator técnico, não inventar identidade individual.
4. A atualização do painel recarrega os dados administrativos, mas ainda precisa ser comprovado que o catálogo público atualiza preço sem novo deploy e sem deixar preço antigo persistido no carrinho.
5. A documentação anterior registra R$ 14,12 como valor fictício de teste em 29/11/2026. Essa evidência é histórica e não comprova o valor atual de cada linha.
6. Há divergência de escopo a resolver antes de precificar: a auditoria anterior registra 18 produtos no banco, enquanto `src/data/menu.js` contém 9 produtos locais. O catálogo do banco e o fallback local precisam ser comparados por ID, nome e status.
7. Os nomes `Pizza Teste` e outros itens de demonstração precisam ser confirmados como produtos reais antes de receber preço público.

### 2.3 Restrições preservadas

- Não alterar pedidos, itens ou snapshots históricos.
- Não alterar preços existentes nesta etapa documental.
- Não executar seed que sobrescreva preço editado pelo administrador.
- Não expor tabelas de pedidos nem conceder grants públicos.
- Não ler, imprimir ou alterar secrets.
- Não reativar checkout.
- Orçamento adicional: R$ 0 / US$ 0. Não criar branch Supabase paga nem contratar plano.

## 3. Pesquisa preliminar de mercado em Maricá

Consulta exploratória realizada em 12/12/2026. Os preços abaixo são referências públicas encontradas em cardápios digitais; podem mudar, depender de promoção, tamanho, bairro e canal de venda. Não são cotação fechada nem equivalência direta aos produtos Turquia.

| Referência local | Itens publicados | Preços observados | Leitura para o projeto |
|---|---|---:|---|
| Bambuí Lanches, Ponta Negra | X-bambuí, X-egg, X-tudo, batata simples e combos | X-bambuí R$ 10; X-egg R$ 11,50; X-tudo R$ 15; batata R$ 10; combos R$ 34–115 | Faixa econômica/tradicional; composição diferente de burger artesanal |
| Elite Burger e Cia, Itaipuaçu | N1 Clássico Burger, N10 Kids, onion rings | N1 promocional R$ 16,99 (preço listado anterior R$ 22,99); N10 R$ 12,99 (anterior R$ 17,99); onion rings 10 un. R$ 22,99 | Referência de lanchonete/burger e porção na região |
| Cantina Burger, Itaipuaçu | Burger artesanal 170 g, combos artesanais e acompanhamentos | Burger a partir de R$ 57,85; combo individual R$ 61,90; batata R$ 21,90; onion rings R$ 21,99 | Segmento artesanal/premium; usar como teto/comparador, não como média para todos os itens |
| Garagem da Massas, Mumbuca | Pizza 30 cm e combos de pizza | 1 pizza + refrigerante R$ 40; 2 pizzas + refrigerante R$ 65; 3 pizzas R$ 95 | Referência local para pizza, mas a receita/tamanho do produto Turquia precisa ser confirmado |

### Fontes consultadas

- Bambuí Lanches: https://bambuilanches.ola.click/products
- Elite Burger e Cia: https://app.cardapioweb.com/elite_burguer
- Cantina Burger: https://menu.brendi.com.br/cantina-burger-itaipuacu
- Garagem da Massas: https://garagemdamassas.ola.click/combos

### Interpretação e limite da pesquisa

O mercado local apresenta segmentos distintos: lanche tradicional econômico, burger artesanal e produto premium. Uma média única seria enganosa. Não se deve atribuir automaticamente R$ 57,85 a qualquer hambúrguer nem comparar uma pizza sem tamanho/sabor definidos a uma pizza de 30 cm.

Antes da carga inicial, completar uma matriz por produto com: composição, peso/tamanho, quantidade, acompanhamentos incluídos, custo conhecido (se fornecido pela loja), comparáveis locais e faixa de referência. Para itens sem comparável equivalente, manter status `needs_review` e exigir decisão da loja. Não inventar custo, margem ou gramatura.

## 4. Modelo comercial proposto

### 4.1 Estados do preço

Adotar estados explícitos no cadastro do produto:

- `provisional`: preço de referência estimado, ainda não aprovado pela loja.
- `approved`: preço confirmado pela loja.
- `needs_review`: sem informação suficiente, produto/composição pendente ou benchmark inadequado.

O estado deve ser independente da disponibilidade do produto (`active`, `hidden`, `out_of_stock`). Preço provisório não deve ser confundido com produto indisponível.

### 4.2 Dados que precisam acompanhar o preço

Cada produto deve manter, no mínimo:

- `price_cents`: valor monetário em centavos, única fonte de cálculo.
- `price_status`: `provisional` / `approved` / `needs_review`.
- `price_source_note`: resumo da referência ou justificativa da estimativa.
- `price_reviewed_at`: data da última revisão comercial, quando aplicável.

O histórico deve ficar em tabela própria, sugerida como `product_price_audit`, contendo produto, valor anterior, valor novo, estado anterior/novo, motivo, origem, ator técnico e timestamp. A tabela deve ser protegida por RLS e não exposta ao cliente público. Não guardar token ou segredo no histórico.

### 4.3 Interface administrativa

Evoluir a área de preços para permitir:

1. Editar valor em reais, mantendo gravação em centavos.
2. Marcar o valor como provisório ou aprovado.
3. Registrar motivo/nota da alteração e referência de mercado.
4. Mostrar estado atual, última atualização e histórico de alterações.
5. Alertar quando um produto estiver sem composição comparável ou com revisão vencida.
6. Salvar com confirmação explícita e feedback de sucesso/erro.
7. Permitir atualização individual primeiro; edição em lote somente depois de testes e revisão de UX.

A aprovação comercial é ação explícita do administrador. O sistema não deve transformar automaticamente um preço provisório em aprovado.

### 4.4 Fluxo de atualização ponta a ponta

```text
Painel /admin
  -> PATCH autenticado /api/admin
  -> validação server-side (centavos, status, motivo e produto)
  -> gravação no Supabase
  -> histórico de auditoria na mesma transação (preferencialmente trigger)
  -> resposta com registro atualizado
  -> painel atualiza seu estado
  -> catálogo público invalida/refaz leitura
  -> cards, modal, carrinho e orçamento usam preço novo
```

A gravação do preço e do histórico precisa ser atômica. Preferir trigger PostgreSQL para garantir que nenhuma alteração de preço feita pelo backend passe sem auditoria. A função de auditoria deve ter `search_path` fixo, privilégio mínimo e não permitir leitura pública do histórico.

A interface pública deve atualizar os valores sem novo deploy. Definir uma estratégia compatível com a arquitetura atual: refetch/invalidação do catálogo após retorno do PATCH, atualização ao recuperar foco/abrir o cardápio e cache curto ou realtime apenas se já estiver disponível sem custo adicional. Não permitir que o carrinho use silenciosamente um preço antigo; revalidar a cotação no servidor antes de qualquer futura criação de pedido.

## 5. Plano de implementação por fases

### Fase A — fechar a matriz de mercado e catálogo

- [ ] Comparar os 18 produtos reportados no Supabase com os 9 itens do fallback `src/data/menu.js`.
- [ ] Identificar IDs duplicados, itens de demonstração, itens sem composição e produtos que não devem ser publicados.
- [ ] Completar descrição, composição, tamanho/peso e acompanhamentos de cada item com informação da loja.
- [ ] Coletar pelo menos 2 comparáveis locais por categoria quando disponíveis.
- [ ] Registrar preço observado, URL, data de consulta, tamanho e canal (salão/delivery).
- [ ] Propor faixa inicial por item e registrar a justificativa.
- [ ] Manter `needs_review` onde os dados não sustentarem uma estimativa.

**Aceite:** matriz rastreável, sem preço inventado e sem itens de demonstração tratados como produto real.

### Fase B — banco e trilha de auditoria

- [ ] Criar migration versionada para metadados de preço e tabela de auditoria.
- [ ] Definir constraints para estados válidos e preços inteiros não negativos.
- [ ] Criar trigger de auditoria para mudanças em preço/status, com valor anterior e novo.
- [ ] Habilitar RLS na tabela de histórico e negar SELECT/INSERT/UPDATE/DELETE a `anon` e `authenticated`.
- [ ] Permitir escrita apenas pelo caminho administrativo server-side já protegido.
- [ ] Confirmar que a migration não altera preços atuais nem pedidos antigos.
- [ ] Revisar migration antes de aplicar em produção; não criar branch Supabase que gere custo.

**Aceite:** migration aplicada com rollback documentado; histórico protegido; teste transacional confirma registro de alteração e reversão sem resíduo.

### Fase C — API administrativa

- [ ] Expandir allowlist do PATCH apenas para campos comerciais aprovados.
- [ ] Validar preço, status, tamanho da nota e motivo; rejeitar campos extras.
- [ ] Garantir resposta com valor/status efetivamente persistidos.
- [ ] Registrar ator técnico `admin_api` enquanto existir token compartilhado; migrar para identidade individual quando houver autenticação por usuário.
- [ ] Aplicar limites de tamanho e rate limit compatível com infraestrutura atual, sem contratar serviço.
- [ ] Não expor chave service_role nem permitir escrita direta pelo browser.

**Aceite:** testes de autorização, validação, atualização e auditoria; chamada sem token continua 401.

### Fase D — painel e catálogo público

- [ ] Exibir badge textual de provisório/aprovado/pendente no painel.
- [ ] Adicionar campo de motivo/fonte e ação explícita de aprovação.
- [ ] Exibir histórico de preço por produto.
- [ ] Atualizar estado do painel após PATCH.
- [ ] Invalidar/refazer leitura do catálogo público sem deploy.
- [ ] Mostrar ao cliente aviso discreto de que os valores são estimativas sujeitas à confirmação enquanto o estado for provisório; remover aviso somente após aprovação da loja.
- [ ] Revalidar preço no carrinho e na camada server-side; preservar snapshots dos pedidos já existentes.

**Aceite:** edição no painel altera Supabase e preço exibido no site; atualização aparece após refetch/foco, sem build ou deploy.

### Fase E — testes e liberação controlada

- [ ] Unit tests para conversão reais/centavos, estados e limites.
- [ ] API tests para token inválido, preço inválido, status inválido, nota ausente e produto inexistente.
- [ ] Teste de auditoria: valor anterior/novo, ator técnico e timestamp.
- [ ] E2E: admin altera preço → consulta banco → abre catálogo público → confere card → adiciona ao carrinho → confere total.
- [ ] Testar atualização concorrente e falha parcial; histórico não pode divergir do produto.
- [ ] Verificar que pedidos antigos preservam snapshots.
- [ ] Rodar `npm run check` e Playwright.
- [ ] Manter `CHECKOUT_ENABLED=false` e `VITE_CHECKOUT_ENABLED=false`.

**Aceite:** CI verde, trilha de auditoria consistente, preço sincronizado e checkout ainda bloqueado.

## 6. Critério para preço provisório

Um valor só pode ser carregado como provisório quando houver:

1. Produto e composição identificados.
2. Comparáveis realmente semelhantes, preferencialmente no município/região.
3. Tamanho/peso e acompanhamentos comparáveis.
4. Data e URL das fontes.
5. Faixa de mercado e justificativa para o valor escolhido.
6. Revisão manual para evitar preço abaixo do custo ou margem inviável, quando a loja fornecer custo dos insumos.

Sem custo dos ingredientes, não é possível afirmar rentabilidade. A referência de mercado posiciona o produto, mas não substitui ficha técnica e cálculo de margem. A loja deve revisar os valores antes de habilitar pedidos.

## 7. Gates e responsabilidades

| Gate | Responsável | Bloqueio |
|---|---|---|
| Composição, gramatura, custo e preço oficial | Loja | Não aprovar preço final sem esses dados |
| Pesquisa e matriz comparativa | Implementação + revisão da loja | Não inventar equivalências |
| Migration e API | Desenvolvimento | Não aplicar DDL sem revisão |
| Auditoria de alteração | Desenvolvimento | Não permitir edição sem histórico |
| Aprovação de preços | Administrador da loja | Ação explícita por item |
| Reativação de checkout | Loja + responsável técnico | Continua bloqueada até aceite integral |

## 8. Estado desta entrega

- [x] Auditoria do fluxo atual painel → API → Supabase.
- [x] Pesquisa preliminar de preços públicos em Maricá.
- [x] Lacunas e divergência 18 produtos no banco × 9 no fallback registradas.
- [x] Arquitetura proposta para preço provisório/aprovado e trilha de auditoria.
- [x] Plano de fases, testes e critérios de aceite.
- [ ] Matriz final de preços por produto.
- [ ] Migration e implementação de metadados/histórico.
- [ ] Teste autenticado de alteração em ambiente remoto.
- [ ] Aprovação comercial da loja.
- [ ] Reativação do checkout (fora do escopo desta entrega).

**Importante:** esta PR é documental. Não altera banco, valores, frontend, API, checkout ou secrets. O checkout permanece desativado.
