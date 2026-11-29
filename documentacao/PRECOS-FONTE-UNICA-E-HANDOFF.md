# Preços — fonte única Supabase + handoff operacional

> Registrado em **29/11/2026 ~17:05 -03** (main).
> Complementa `PROXIMOS-PASSOS.md` e o `ROADMAP.md`.
> **Não inventar preços comerciais.** Só gravar valores confirmados pela loja.

## Arquitetura confirmada (já implementada)

```
Supabase · products.price_cents   ←── fonte única de verdade
        │
        ├─► Cardápio do site     (useCatalog / leitura anon ou service)
        ├─► Sacola               (quoteCart recalcula a partir do catálogo atual)
        ├─► Checkout             (mesma fonte; total exibido = total que será cobrado)
        ├─► POST /api/orders     (RPC create_order grava snapshot unit_price_cents)
        │
        └─◄─ Painel /admin
              PATCH /api/admin  { entity: "product", id, updates: { price_cents } }
              → atualiza a linha em products no Supabase
```

Regras:

1. O navegador **nunca** é autoridade de preço.
2. Alteração de preço no painel **já grava no Supabase** (código em `AdminPage.jsx` + `api/admin.js`).
3. Site, sacola e checkout passam a refletir o novo valor na **próxima leitura** do catálogo.
4. Pedidos **já gravados** mantêm o snapshot da época (correto; não reescrever histórico).
5. `ADMIN_TOKEN` e rotação de token **fora do escopo** deste handoff (permanece como está).

## Estado dos preços em produção (29/11/2026)

Lido via `GET /api/admin` autenticado. 18 produtos ativos:

| id | nome | price_cents | R$ | image_url |
|---|---|---:|---:|---|
| combo-1 | Combo Turquia Especial | 2990 | 29,90 | sim |
| combo-2 | Combo Família | 2990 | 29,90 | sim |
| combo-3 | Combo Duplo Smash | 2990 | 29,90 | sim |
| tabua | Tábua Mista | **2211** | **22,11** | não |
| tabucama | Tábua Cama | 2990 | 29,90 | não |
| batata | Porção de Batata | 2990 | 29,90 | não |
| cebola | Rings de Cebola | 2990 | 29,90 | não |
| baca | Baca Burger | 2990 | 29,90 | não |
| passa | Passa Burger | 2990 | 29,90 | não |
| lanche-1 | X-Burguer Clássico | 2990 | 29,90 | sim |
| lanche-2 | X-Bacon Crocante | 2990 | 29,90 | sim |
| lanche-3 | X-Salada Especial | 2990 | 29,90 | sim |
| pizza | Pizza Teste | 2990 | 29,90 | não |
| x-turquia | X-Turquia | 2990 | 29,90 | não |
| porcao-1 | Batata Rústica com Alecrim | 2990 | 29,90 | sim |
| porcao-2 | Anéis de Cebola Empanados | 2990 | 29,90 | sim |
| porcao-3 | Frango Crocante em Tiras | 2990 | 29,90 | sim |
| pidoce | Pi Doce | 2990 | 29,90 | não |

Observações:

- Quase tudo ainda é **seed provisório** (R$ 29,90).
- `tabua` está divergente (R$ 22,11) — provavelmente edição de teste via `/admin`. **Não normalizar sem confirmação da loja.**
- Fallback local `src/data/menu.js` (também R$ 29,90 + aviso de provisório) só entra se a leitura do Supabase falhar ou não trouxer produtos utilizáveis. Com catálogo remoto saudável, o site usa o banco.

## O que este agente **não** pode fazer agora

- Não há acesso de escrita ao projeto Supabase (`sxpsewnfgpkppqivzvcc`) nesta sessão (sem service role exposta, sem SQL Editor, sem MCP Supabase).
- Não há lista oficial de preços confirmada pela loja no repositório.
- Por política do projeto: **não assumir nem inventar preço comercial.**

Portanto a **alteração dos valores em `products.price_cents`** fica como primeiro passo do próximo agente/humano com acesso.

---

## Handoff — primeiro passo para o próximo agente

### Pré-requisitos

1. Acesso ao Supabase do projeto (`turquia-lanches` / ref `sxpsewnfgpkppqivzvcc`) **ou** uso do painel `/admin` com o `ADMIN_TOKEN` já configurado na Vercel.
2. Lista oficial da loja: `id` (ou nome inequívoco) + preço em reais para cada produto ativo.
3. Confirmação explícita do valor da **Tábua Mista** (`tabua`).

### Passo 1 (obrigatório) — gravar preços oficiais no Supabase

**Opção preferida (já suportada pelo código):**

1. Abrir `https://turquia-marica.vercel.app/admin`
2. Autenticar com o `ADMIN_TOKEN` atual do ambiente
3. Para cada produto: editar o preço → o front envia `PATCH /api/admin` com `price_cents` → grava em `products`
4. Clicar “Atualizar Dados” e conferir a lista

**Opção alternativa (SQL / Table Editor):**

```sql
-- Exemplo — substituir pelos valores oficiais confirmados
UPDATE public.products SET price_cents = 3490 WHERE id = 'combo-1';
-- ... um UPDATE por produto ...
```

Não rodar UPDATE em massa com valor inventado.

### Passo 2 — validar propagação (site, sacola, pedido)

1. Abrir o site em produção (hard refresh) → cardápio mostra os novos preços.
2. Adicionar itens na sacola → subtotal confere com o banco.
3. Finalizar um pedido de teste identificável.
4. Conferir em `order_items` que `unit_price_cents` = preço oficial do momento.
5. Conferir o mesmo pedido no `/admin`.

### Passo 3 — registrar no repo

- Atualizar esta página ou `PROXIMOS-PASSOS.md` com a data e a confirmação de que os preços oficiais estão no banco.
- Só então considerar o item “preços reais publicados” do critério de lançamento como atendido.

### O que **não** fazer neste handoff

- Não alterar `ADMIN_TOKEN`.
- Não reescrever pedidos antigos.
- Não remover o fallback `menu.js` sem evidência de que o catálogo remoto está estável e completo.
- Não cadastrar `product_options` sem nomes/preços oficiais (D2).
- Não assumir que R$ 29,90 é o preço final de nenhum item.

## Critério de pronto (preços)

- [ ] Loja entregou lista oficial (nome/id + preço em R$).
- [ ] Todos os produtos ativos em `products` com `price_cents` = valor oficial.
- [ ] `tabua` com valor confirmado (não deixar 2211 por acidente).
- [ ] Site e sacola exibem os valores do banco.
- [ ] Pedido de teste grava snapshot correto.
- [ ] Documentação atualizada com a data da sincronização.

## Referências de código

- Escrita: `src/pages/AdminPage.jsx` (`handleUpdateProductPrice`) → `api/admin.js` (PATCH product)
- Leitura catálogo: `src/services/catalog.js` / `useCatalog`
- Recálculo sacola: `quoteCart` (preço sempre do catálogo atual)
- Snapshot no pedido: RPC `create_order` (usa preço do banco, não o body do cliente)
