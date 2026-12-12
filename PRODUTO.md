# PRODUTO — Turquia Lanches Digital

> Documento de conceito e princípios. Quase não muda.
> Última atualização: 12/12/2026.

## O que é

Plataforma digital própria da **Turquia Lanches** (Parque Nanci, Maricá/RJ).

Objetivo: site institucional + catálogo comercial ativo + fluxo de pedidos com persistência real no Supabase, com WhatsApp apenas como canal complementar de comunicação.

Produção: https://turquia-marica.vercel.app/

## Princípios invioláveis

1. **Supabase é a fonte única e obrigatória** de catálogo, preços, zonas de entrega e pedidos. Não existe modo de produção baseado só em localStorage, WhatsApp ou dados estáticos.
2. **Preço oficial vive exclusivamente em** `public.products.price_cents`. O navegador nunca é autoridade de preço, taxa ou total.
3. **Único canal autorizado a alterar preço** é o painel `/admin` autenticado (via backend com `ADMIN_TOKEN`). Qualquer outro caminho de escrita de preço é proibido.
4. **Todo pedido finalizado deve ser gravado** no Supabase de forma transacional (RPC `create_order`). WhatsApp não substitui a gravação.
5. **Checkout permanece desativado** em produção até validação ponta a ponta + aceite comercial explícito da loja.
6. **Snapshots de pedido são imutáveis**. Mudança futura de preço ou produto não altera pedidos já gravados.
7. **Segredos nunca vão pro frontend**. `SUPABASE_SERVICE_ROLE_KEY` e `ADMIN_TOKEN` existem somente no servidor.
8. **Não inventar dados comerciais**. Preços de teste (ex.: R$ 14,12) não são preços oficiais. Não publicar, não tratar como reais.
9. **Custo adicional objetivo: R$ 0**. Não contratar serviços, upgrades ou recursos pagos sem autorização explícita.
10. **Tudo é registrado**. Qualquer ação relevante (mesmo sem PR, commit ou deploy) deve constar no `documentacao/REGISTRO-OPERACIONAL.md`.

## O que está dentro do escopo atual

- Site institucional (home, localização, avaliações, etc.)
- Catálogo remoto lido do Supabase
- Sacola e checkout (com bloqueio de segurança)
- Painel administrativo mínimo (`/admin`) para pedidos e preços/disponibilidade
- Persistência de pedidos via RPC
- Kill switches de checkout (`VITE_CHECKOUT_ENABLED` + `CHECKOUT_ENABLED`)

## O que está fora do MVP / fora do escopo atual

- Login de cliente
- Pagamento online
- App nativo
- Marketplace (iFood etc.)
- Gestão avançada de estoque
- Automação completa de WhatsApp Business
- CRUD completo de categorias, opcionais, zonas e produtos (ainda pendente — ver ROADMAP)

## Hierarquia de fontes de verdade

1. Código e configuração reais no repositório e nos serviços (Supabase, Vercel)
2. `PRODUTO.md` (este arquivo) — princípios e escopo
3. `ROADMAP.md` — estado atual e plano ordenado
4. `documentacao/REGISTRO-OPERACIONAL.md` — histórico de execução
5. `AGENTS.md` — regras de comportamento para agentes de IA
6. Demais documentos em `documentacao/` só como apoio; em caso de conflito, prevalece o que está acima

## Regras de preço (resumo)

- Fonte única: `products.price_cents`
- Escrita: somente `/admin` → backend autenticado → Supabase
- Leitura: catálogo, sacola, checkout e API sempre recalculam a partir do banco
- Pedidos gravados preservam o preço do momento (snapshot)
- Seed / fallback local nunca sobrescreve nem se apresenta como preço comercial

## Segurança mínima

- RLS ativo nas tabelas de negócio
- Pedidos não têm grants/policies públicas para `anon`/`authenticated`
- `create_order` executável somente por `service_role`
- Admin exige Bearer token válido (comparação em tempo constante)
- Token administrativo não é persistido em `sessionStorage`

---

Qualquer mudança de conceito ou princípio deve atualizar este arquivo e ser registrada no `REGISTRO-OPERACIONAL.md`.
