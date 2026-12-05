# Teste funcional — cardápio e painel administrativo (05/12/2026)

## Escopo e segurança

Validação executada contra a produção publicada em `https://turquia-marica.vercel.app`, sem criar pedidos, alterar preços, alterar status, gravar dados no Supabase ou aplicar migrations.

- Supabase: `turquia-lanches` (`sxpsewnfgpkppqivzvcc`), estado `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Vercel: projeto `turquia-marica`, deployment `READY`, branch `main`, commit `026040bf6966d9268755c150a6454bbc2499b6d3` (merge da PR #79).
- GitHub: PRs #79 e #81 integradas; consulta de PRs abertas não retornou itens.
- GitHub Actions Quality no commit de produção: run #226, `success`.
- Vercel Runtime Errors (últimas 24h): nenhum erro agregado encontrado.

## 1. Teste real do cardápio

Teste de navegador Chromium/Playwright na URL de produção:

| Verificação | Resultado |
|---|---|
| Home | HTTP 200 |
| Título da página | `Turquia Lanches | Lanches em Parque Nanci, Maricá` |
| Cardápio carregado | 18 cards |
| Categorias visíveis | Todos, Combos, Lanches, Porções, Sobremesas |
| Filtro Lanches | 7 cards após selecionar |
| Adicionar produto à sacola | botão encontrado; primeiro card passou para `data-in-cart=true` |
| Preço renderizado | 18 de 18 cards exibem R$ 14,12 |

O menu carregou dados remotos do Supabase, e não o fallback local. A interface renderiza o preço remoto de cada produto.

### Conferência direta do Supabase

- 5 categorias: Combos (7 produtos ativos), Lanches (7), Porções (3), Bebidas (em construção, 0), Sobremesas (1).
- 18 produtos, todos ativos.
- Os 18 produtos têm o mesmo `price_cents=1412` (R$ 14,12).
- 0 grupos de opcionais e 0 opções cadastradas.
- 3 zonas de entrega ativas.

**Risco comercial:** R$ 14,12 é o preço fictício de teste já documentado anteriormente. Como o catálogo remoto está confirmado, o frontend o trata como preço oficial e não exibe o aviso de contingência. Não alterar os valores automaticamente; a loja precisa definir os preços comerciais e a atualização deve continuar restrita ao painel administrativo autorizado.

## 2. Teste do modo administrativo

Teste real de navegador na rota `/admin`:

| Verificação | Resultado |
|---|---|
| Rota /admin | HTTP 200; aplicação SPA carregada |
| Campo de senha | Presente |
| Botão Acessar Painel | Presente |
| Token inválido | Mensagem “Token inválido ou expirado.” |
| Estado após rejeição | Permaneceu não autenticado |

Testes HTTP adicionais:

- `GET /api/admin` sem token: HTTP 401, `UNAUTHORIZED`.
- `GET /api/admin` com token inválido: HTTP 401, `UNAUTHORIZED`.
- `PATCH /api/admin` com token inválido: HTTP 401, `UNAUTHORIZED`. O payload de teste tentou apenas alterar o preço de `combo-1`, mas foi rejeitado antes de qualquer gravação.
- `GET /api/health`: HTTP 200, `status=ok`.

O código de `api/admin.js` valida o Bearer token no servidor antes de criar o cliente Supabase com service role. As operações de preço aceitam somente `price_cents` ou `status`, e o painel envia PATCH autenticado.

**Limite do teste:** não usei nem tentei recuperar `ADMIN_TOKEN`. Portanto, o fluxo autenticado real (carregar pedidos/produtos, atualizar preço ou status) não foi executado. Isso exige uma sessão administrativa legítima. Nenhuma escrita foi feita.

## 3. Findings de segurança Supabase — ainda críticos

A consulta SQL read-only direta confirmou que a migration de hardening ainda não foi aplicada em produção.

- Histórico remoto contém somente cinco migrations até `20261128055419 create_order_grants`; não há registro da migration `20261205120000_harden_public_privileges`.
- `anon` e `authenticated` têm privilégios efetivos `TRUNCATE`, `INSERT`, `UPDATE` e `DELETE` em todas as sete tabelas públicas auditadas: `categories`, `products`, `product_option_groups`, `product_options`, `delivery_zones`, `orders` e `order_items`.
- As policies de SELECT de `categories`, `products`, `product_option_groups` e `product_options` têm expressão `true`; os nomes das policies não restringem os registros a ativos.
- `orders` e `order_items` continuam sem policies RLS.
- O Advisor de segurança confirma duas tabelas com RLS sem policy (`orders`, `order_items`) e `public.handle_updated_at` com search_path mutável.
- O Advisor de performance confirma duas FKs sem índice: `product_option_groups.product_id` e `product_options.group_id`; também lista seis índices não utilizados, que não devem ser removidos sem análise.

RLS não neutraliza o privilégio `TRUNCATE`. A exposição é real e permanece bloqueador de segurança. A API administrativa responder 401 corretamente não corrige os grants diretos do banco.

## 4. Conclusão

- **Cardápio:** carrega e filtra os 18 produtos; adicionar à sacola funciona. Entretanto, exibe os preços fictícios de R$ 14,12 como se fossem oficiais.
- **Admin:** a tela de login abre e rejeita credenciais inválidas; o endpoint exige autenticação. O fluxo com token válido permanece não testado.
- **Produção:** deployment READY e Quality #226 passou; isso não substitui a validação do fluxo administrativo autenticado nem resolve os grants do banco.
- **Segurança Supabase:** bloqueador crítico confirmado. Não liberar operação comercial/pedidos enquanto os privilégios públicos não forem corrigidos e validados em staging.

## 5. O que não foi feito

- Nenhuma escrita no banco, pedido de teste ou mudança de preço/status.
- Nenhuma leitura, cópia ou exposição de segredos.
- Nenhuma migration, grant, revoke ou alteração de policy aplicada.
- Nenhuma alteração no código da aplicação ou deployment.
- Nenhuma alteração em pedidos existentes.

## Próximos passos controlados

1. Definir e publicar os preços comerciais pelo fluxo administrativo autorizado, sem seed automático.
2. Corrigir grants e policies em staging, validar regressões e plano de rollback; só então solicitar autorização para produção.
3. Executar teste autenticado do painel com o responsável da loja usando sessão legítima, sem compartilhar o token no chat.
4. Revalidar catálogo, sacola, checkout bloqueado/liberado e persistência em staging antes de qualquer pedido real.
