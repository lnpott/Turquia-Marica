# Validação de estado e readiness — Turquia Lanches

**Data:** 11/12/2026 (BRT)  
**GitHub main:** `24dc0f450f5ccf9dc87d40e7ad72a15c6089d26f`  
**Vercel:** `turquia-marica` / `prj_7POeJLsuXiscd9oFqOGwLsQnjogZ`  
**Supabase:** `turquia-lanches` / `sxpsewnfgpkppqivzvcc`

## 1. Estado consolidado

| Item | Resultado |
|---|---|
| PR #92 | Merged, commit `ce846fc` |
| PR #94 | Merged, commit `dbd72e4` |
| PR #95 | Merged, commit `2d47bb7` |
| PR #96 | Merged, commit `24dc0f4` |
| PR #93 | Fechada sem merge, supersedida pela #95 |
| Supabase principal | `ACTIVE_HEALTHY`, PostgreSQL 17.12 |
| Tabelas | 8/8 presentes, RLS habilitado |
| Migration ledger | 8/8 versões remotas correspondem ao diretório local |
| Branch Supabase `main` | `FUNCTIONS_DEPLOYED`, preview `ACTIVE_HEALTHY` |
| Vercel Production | `READY` no commit `24dc0f4` |
| CI Quality #280 | Success, incluindo `npm run check` e Playwright E2E |
| Runtime errors Vercel | Nenhum cluster retornado na janela de 24h |

## 2. Smoke tests de produção

- `GET /`: deployment/alias de produção ativo; homepage já verificada em auditorias anteriores.
- `GET /api/health`: HTTP 200. Este endpoint é liveness e não consulta o Supabase.
- `GET /api/admin` sem token: HTTP 401, comportamento esperado.
- `GET /api/orders`: HTTP 405 com `Allow: POST`, comportamento esperado.
- `GET /api/products` e `GET /api/delivery-zones`: HTTP 404. Essas rotas serverless não existem; o frontend consulta as tabelas diretamente com Supabase JS. Não interpretar como falha de API esperada.
- Preview da PR #96: `GET /api/ready` HTTP 200 com `publicCatalog=ok`, `publicOrders=blocked` e `serverAdmin=ok`. A rota valida acesso sem ler linhas de pedidos.

## 3. Supabase

- Oito tabelas públicas presentes, todas com RLS.
- Leitura pública restrita ao catálogo/entrega.
- Tabelas de pedidos sem grants/policies diretos para `anon` e `authenticated`.
- `create_order(jsonb)` SECURITY DEFINER com search_path vazio e EXECUTE apenas para `service_role`.
- Consulta SQL read-only atual confirmou: `anon` e `authenticated` sem SELECT/INSERT/UPDATE/DELETE em `orders`, `order_items` e `order_item_options`; `service_role` com acesso operacional. Catálogo mantém SELECT e sem escrita pública.
- Migration ledger remoto contém as mesmas oito versões que `supabase/migrations`.
- Branch de desenvolvimento reporta `FUNCTIONS_DEPLOYED` e `preview_project_status=ACTIVE_HEALTHY`.
- Default ACL de objetos futuros criados por `supabase_admin` permanece como risco residual. A sessão disponível não possui membership desse role. Não tentar contornar.

## 4. Vercel

As variáveis essenciais `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` e `ADMIN_TOKEN` constam configuradas para Production. Os valores não foram descriptografados, lidos ou exibidos.

O deployment de produção `dpl_48Jy2DzphmPKiSvERj3behVcN7NR` está `READY`, associado ao commit `24dc0f4`.

## 5. Alteração preparada nesta branch

Foi adicionado `GET /api/ready`, um probe read-only que:
- usa o cliente `anon` para validar as relações de catálogo/entrega;
- usa `service_role` para validar as relações usadas pela administração backend-only;
- usa `limit(0)` para validar acesso e relacionamentos sem ler linhas de pedidos;
- não chama a RPC de criação de pedido e não grava dados;
- não retorna mensagens internas nem valores de credenciais.

Testes unitários adicionados cobrem sucesso, variáveis ausentes, falha no escopo público, falha no escopo backend, acesso público indevido a pedidos e método HTTP inválido.

**Estado da alteração:** Preview `dpl_C3GKfbwDFB9oFdCaumgUU4yAuMwQ` READY no commit `8582134`; `GET /api/ready` 200. CI Quality #283 concluído com sucesso, incluindo `npm run check` e Playwright E2E. PR #96 merged; Production deployment READY e readiness 200 confirmada.

## 6. Bloqueios comerciais

- Os preços atuais (R$ 14,12) são dados de teste, não preços comerciais.
- Não há grupos/opções cadastrados no banco.
- Produtos, preços, taxas/raios, horário, pagamento, WhatsApp e política de privacidade ainda dependem de confirmação da loja.
- Não foi criado pedido real nem pedido de teste nesta sessão.

## 7. Alterações remotas não realizadas

- Nenhuma migration/SQL de escrita executada.
- Nenhuma alteração de grants, RLS, policies ou default ACL.
- Nenhum secret alterado ou descriptografado.
- Nenhum dado comercial ou pedido modificado.
- Nenhum deploy de produção promovido manualmente.

## 8. Próximos gates

1. CI Quality #283 e Preview READY concluídos.
2. `GET /api/ready` 200 confirmado; catálogo público acessível e tabelas de pedidos bloqueadas para anon.
3. Teste visual do catálogo remoto e bloqueio de checkout em Preview.
4. Testes controlados de RPC/idempotência sem pedidos reais.
5. Aceite comercial da loja.


## 9. Pós-merge em produção

- PR #96 merged por squash no commit `24dc0f450f5ccf9dc87d40e7ad72a15c6089d26f`.
- Vercel Production deployment `dpl_48Jy2DzphmPKiSvERj3behVcN7NR` READY.
- `GET /api/ready` produção HTTP 200: catálogo público ok, pedidos bloqueados para anon, acesso administrativo backend ok.
- Smoke: homepage 200, health 200, admin sem token 401, orders GET 405.
- CI Quality #284 success: `npm run check` e 44 testes Playwright E2E passaram.
- CI push main #285 estava em execução no momento da atualização.
