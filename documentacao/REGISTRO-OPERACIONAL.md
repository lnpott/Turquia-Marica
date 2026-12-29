## Sessão 29/12/2026 (BRT) — Login simples com telefone

**Responsável:** lnpott  
**Assistente:** Grok

### O que foi feito
- Contexto `CustomerContext` (telefone + nome salvos no localStorage do aparelho).
- Página `/conta` (“Minha conta”): entra com telefone, sem senha e sem SMS.
- Link “Conta” no header (desktop).
- Checkout preenche automaticamente nome e telefone se o cliente já salvou.

### Como funciona
1. Cliente entra em /conta e salva o telefone.
2. Na próxima compra o checkout já vem com nome e telefone.
3. Dados ficam só neste navegador. Sem cadastro no servidor.

### Observação
Histórico de pedidos continua só no Admin (consulta por telefone). Não há OTP.

---

## Sessão 29/12/2026 (BRT) — Confirmação ao cliente no Admin

**Responsável:** lnpott  
**Assistente:** Grok

### O que foi feito
- Botão de notificação ao cliente no Admin ficou mais claro:
  - Status **Confirmado** → botão verde “Confirmar ao Cliente”
  - Status **Saiu para entrega** → botão verde “Avisar Saída”
  - Outros status → botão contorno “Notificar Cliente”
- Continua abrindo o WhatsApp do cliente com a mensagem pronta (wa.me). Não envia sozinho.

### Observação
Envio automático via API do WhatsApp ficou de lado (não configurado).

---

## Sessão 29/12/2026 (BRT) — Entregador no Admin

**Responsável:** lnpott  
**Assistente:** Grok

### O que foi feito
- Migration criada: `supabase/migrations/20261229120000_add_driver_name_to_orders.sql`
  - Adiciona coluna `driver_name text` em `orders`.
- `api/admin.js`: PATCH de pedido agora aceita `status` e/ou `driver_name`.
- `AdminPage.jsx`: campo “Entregador” ao lado do status. Salva no Supabase ao sair do campo.

### Pendente (manual)
Rodar o SQL da migration no Supabase remoto para a coluna existir.

### Como usar
1. No Admin, aba Pedidos.
2. Digite o nome do entregador no campo e saia do campo (blur) → grava.
3. Mude o status para “Saiu para entrega” quando o entregador realmente sair.
4. O nome fica visível na lista e no Supabase.

---

## Sessão 29/12/2026 (BRT) — Checkout liberado em produção

**Responsável:** lnpott  
**Assistente:** Grok

### O que foi feito
- Criadas/atualizadas as variáveis de ambiente na Vercel (Production):
  - `CHECKOUT_ENABLED=true`
  - `VITE_CHECKOUT_ENABLED=true`
- Redeploy de produção disparado: `dpl_2YhmQYUqzxVSk7Hn8q3izUqkgDQH` → **READY**.
- `/api/ready` agora retorna `checkoutEnabled: true`.

### Fluxo liberado
Item → Sacola → Checkout → POST /api/orders → RPC create_order (Supabase) → Página de confirmação com link WhatsApp → Pedido visível no Admin.

### Observação
Preços ainda são de teste. Pode ser revertido a qualquer momento removendo as variáveis.

---

## Sessão 29/12/2026 (BRT) — Auditoria do fluxo completo de pedido

**Responsável:** lnpott  
**Assistente:** Grok

### Objetivo
Item → Sacola → Pedido feito → Envio WhatsApp para a loja → Registro no Supabase → Visível no Admin.

### Estado atual (auditoria)
- **Catálogo / Item**: OK. Produtos vêm do Supabase (`price_cents`). Adicionar à sacola funciona.
- **Sacola (`CartPage`)**: OK. Mostra itens e subtotal. Botão “Continuar para Entrega” bloqueado se `VITE_CHECKOUT_ENABLED !== true`.
- **Checkout (`CheckoutPage`)**: Código completo (nome, telefone, endereço, zona, pagamento, observações). Submissão bloqueada pelo mesmo flag. Envia `POST /api/orders` com idempotencyKey.
- **API `/api/orders`**: Pronto. Valida payload, chama RPC `create_order` no Supabase (service role). Retorna orderNumber, totais e itens. Bloqueado se `CHECKOUT_ENABLED !== true`.
- **WhatsApp**: `buildOrderWhatsAppUrl` monta o link `wa.me` com o pedido já persistido (itens, opcionais, endereço, total, pagamento). Usado na página de confirmação.
- **Admin**: Aba Pedidos lista pedidos do Supabase. Botão “Notificar Cliente” gera link WhatsApp de status.
- **Supabase**: RPC `create_order` já aplicada (histórico). Dados do cliente + itens + opções ficam em `orders`, `order_items`, `order_item_options`.

### Bloqueio atual
Checkout desligado por design:
- `CHECKOUT_ENABLED` (server) = false
- `VITE_CHECKOUT_ENABLED` (client) = false

### Plano para liberar
1. Setar as duas variáveis como `true` na Vercel (production).
2. Redeploy (automático após mudança de env).
3. Testar fluxo completo com 1 item de teste.
4. Confirmar pedido no Admin e link WhatsApp.

### Riscos / observações
- Preços ainda são de teste (R$ 14,12 / 15,10).
- Zonas de entrega existem (3).
- Segurança secundária conforme combinado; flags podem ser revertidas a qualquer momento.

---

## Sessão 29/12/2026 (BRT) — Melhoria no formulário de edição de produto

**Responsável:** lnpott  
**Assistente:** Grok

### O que foi feito
- Adicionados rótulos visíveis em **Ordem** e **Descrição** no formulário de edição de produto do Admin.
- Campo de imagem alterado para somente visualização (miniatura), sem edição de URL.
- Commit: `7718f08`. Deployment de produção READY.

### Motivo
O campo de ordem aparecia como um número solto sem rótulo, causando confusão. Imagem não precisa ser editável no fluxo atual.

---

## Sessão 29/12/2026 (BRT) — Correção de build e deploy das melhorias AGE2

**Responsável:** lnpott  
**Assistente:** Grok

### O que foi feito
1. PR #124 (feat/age2-funcional-sync-whatsapp) mergeada em main (`d930dc1`).
2. Deploy de produção falhou por erro de sintaxe JSX em `AdminPage.jsx` (seção de produtos sem `}` de fechamento após mudança para `&&`).
3. Arquivo restaurado completo com o fechamento correto (`</section>}`) e demais melhorias preservadas (resiliência do catálogo, abas isoladas, modal via portal).
4. Commit de correção: `c0529cb`.
5. Novo deployment de produção `dpl_8A7jZXNUbs16CLwsKkbs74rhSY86` ficou **READY**.

### Melhorias agora em produção
- Catálogo mantém último estado válido em falha/timeout (`useCatalog`).
- Abas do Admin isoladas (lista de pedidos só na aba Pedidos).
- Modal de opcionais via `createPortal`.
- Fluxo de WhatsApp de pedido e status intacto.

### O que não foi feito
- Validação autenticada completa no Admin (CRUD de preço + reflexo na vitrine).
- Substituição de preços de teste.
- Habilitação de checkout.

### Estado
Produção alinhada ao commit `c0529cb`. Pronto para testes funcionais.

---## Sessão 28/12/2026 (BRT) — Reorganização documental e checkpoint de estado

### Identificação e plano
- Solicitante: usuário do projeto.
- Agente de análise e executor documental: ChatGPT (GPT-6), integração GitHub nesta conversa.
- Modelo/versão: GPT-6; versão de backend não exposta.
- Ambiente: leitura remota via GitHub/Supabase/Vercel connectors; escrita GitHub por objetos Git (branch, blobs, tree e commit).
- Escopo: documentação, governança de agentes, rastreabilidade, limpeza de referências obsoletas. Sem código funcional, migrations, SQL de escrita, segredos ou dados comerciais alterados.
- Plano: (1) confirmar HEAD e estado dos serviços; (2) definir documentos canônicos e fonte única por tema; (3) atualizar README, Produto, Roadmap, handoff e regras de agentes; (4) inicializar/atualizar registro com plano e execução desta sessão; (5) sincronizar checklist/decisões/manual; (6) retirar arquivos obsoletos e registrar destino histórico; (7) criar commit e publicar branch; (8) verificar árvore/commit resultante.
- Critérios: documentação sem status antigos apresentados como atuais, protocolo de plano antes/resultado depois obrigatório para agentes, documentos redundantes retirados, mudanças exclusivamente documentais e histórico preservado por Git.

### Estado inicial confirmado (read-only)
- GitHub main observado: `35fa5938c529b662b7684c1aaa1602ad98685a4e`.
- Vercel Production: deployment `dpl_BQHxcnFpkrgiq6VXjZhG5KkWLNTM`, READY no SHA `35fa593`.
- Supabase `sxpsewnfgpkppqivzvcc`: ACTIVE_HEALTHY, PostgreSQL 17.12, 11 migrations.
- Contagens SQL read-only: 5 categories, 18 products, 0 product_option_groups, 0 product_options, 3 delivery_zones, 1 order, 1 order_item, 0 order_item_options. RLS habilitado nas 8 tabelas.
- Painel administrativo ampliado implementado/publicado; validação autenticada completa ainda pendente.
- Checkout Production permanece desativado; preços R$ 14,12 são teste.
- Registro operacional anterior tinha sessões históricas; não foi apagado para preservar rastreabilidade. Esta sessão foi adicionada no topo.

### Execução real
- Atualizados: README, PRODUTO, ROADMAP, TURQUIA_AI_CONTEXT e AGENTS.
- Atualizados/sincronizados: CHECKLIST-LANCAMENTO, DECISOES-PENDENTES, OPERACAO-ADMIN, índice de histórico e REGISTRO-OPERACIONAL.
- Removidos do caminho ativo: GUIA.md, PROXIMOS-PASSOS.md, STATUS-ATUAL-2026-12-12.md, STATUS-OPERACIONAL-2026-12-12.md, PLANO-EXECUCAO-2026-12-11.md e ADMIN-OPERACIONAL.md. Conteúdo e motivo da retirada documentados no índice de histórico; versões originais permanecem recuperáveis no histórico Git.
- Reorganizada a hierarquia documental e corrigidas referências quebradas/legadas do README.
- AGENTS passa a exigir identificação do agente executor, modelo/versão quando disponível, ferramenta, plano prévio, escopo, critérios, testes, resultado real, desvios, evidências, commit/push/PR/deploy e pendências.
- Roadmap estabelecido como fonte única de estado e próximo passo.
- Nenhuma alteração em código de aplicação, Supabase, variáveis, segredos ou dados comerciais.

### Validação
- Estado inicial de GitHub, Vercel, Supabase e contagens consultados.
- Testes de aplicação/lint/build/E2E não executados: mudança exclusivamente documental, sem checkout local/runner nesta sessão.
- Deploy automático da Vercel após push não é assumido nem validado; eventual deployment de docs-only deve ser consultado separadamente.
- Validação final de commit/tree/branch será registrada após publicação.

### Resultado
- Estado nesta etapa: EM EXECUÇÃO, até commit/push e verificação final.

---

## Sessão 25/12/2026 (BRT) — Auditoria pós-restauração AdminPage

### Escopo e método
Auditoria de leitura no GitHub (main e código), Supabase (estado, migrações, tabelas, RLS, policies, grants, RPC, Advisor) e Vercel (projeto/deploy). Nenhuma alteração funcional, migration, segredo ou dado comercial foi feita durante a auditoria. Tentativa de smoke test HTTP externo via terminal não funcionou porque o ambiente de execução não resolve DNS; portanto os endpoints não foram revalidados diretamente nesta sessão.

### GitHub / código
- `main` confirmado em `fe325934ec1d3327050fbd546178c3e61f6c00f7`.
- `src/pages/AdminPage.jsx` recuperado e completo (46.221 caracteres), com as quatro abas `orders`, `products`, `options` e `delivery`, cinco ocorrências de `turquia:catalog-updated` e JSX final íntegro.
- `api/admin.js`: métodos GET/POST/PATCH, validação Bearer `ADMIN_TOKEN`, comparação `timingSafeEqual`, serviço Supabase usando `SUPABASE_SERVICE_ROLE_KEY` apenas no servidor, limites de listagem e validação de entidades/status/preços conforme código.
- `src/services/catalog.js` lê categorias/produtos/zonas ativos; os eventos do Admin são destinados a atualização imediata do catálogo no cliente.
- Scripts disponíveis: `npm run lint`, `npm test`, `npm run build`, `npm run test:e2e` e `npm run check`. Nenhum deles foi executado nesta auditoria via conectores GitHub.

### Vercel
- Projeto `turquia-marica`, framework Vite, Node 22.x, região de funções `gru1`.
- Deployment Production mais recente: `dpl_GpDTaD5X9SDvQhPeGCqVoe5mBvmX`, estado **READY**, ligado ao mesmo SHA de `main` (`fe325934ec1d3327050fbd546178c3e61f6c00f7`).
- Domínios do projeto incluem `https://turquia-marica.vercel.app/`.
- READY comprova build/deploy da plataforma, não valida login Admin, persistência CRUD, fluxo de pedido ou checkout real.

### Supabase
- Projeto `sxpsewnfgpkppqivzvcc`: **ACTIVE_HEALTHY**, PostgreSQL 17.12; migrations aplicadas listadas pelo Supabase e 11 migrations versionadas/documentadas.
- Tabelas públicas encontradas: `categories`, `delivery_zones`, `order_item_options`, `order_items`, `orders`, `product_option_groups`, `product_options`, `products`. RLS está habilitado em todas as oito.
- Policies atuais: SELECT público limitado a categoria ativa, zona ativa, produtos ativos em categoria ativa e opcionais associados a produtos/categorias ativos. Tabelas de pedidos/itens/opções de pedido têm RLS sem policies; acesso esperado via backend/service role. Advisor INFO reporta 3 tabelas RLS sem policies (`orders`, `order_items`, `order_item_options`), não é por si só prova de exposição pública.
- Grants observados: `anon`/`authenticated` com SELECT apenas no catálogo público; não foram observados grants diretos para essas roles nas tabelas de pedidos. `service_role` possui privilégios amplos, inclusive DELETE/TRUNCATE nas tabelas públicas, risco relevante caso a chave privilegiada vaze.
- RPC `create_order(jsonb)` está SECURITY DEFINER, com `search_path` vazio e EXECUTE apenas para `postgres`/`service_role`; `anon`/`authenticated` não aparecem no ACL. `handle_updated_at` é SECURITY INVOKER e usa `search_path=pg_catalog`.
- **Risco de hardening persistente:** default ACL de `supabase_admin` no schema `public` ainda concede privilégios de tabelas/sequências/funções a `anon`, `authenticated` e `service_role` para objetos futuros. Não foi corrigido nesta auditoria. Default ACL de `postgres` também concede DML/DELETE/TRUNCATE a `service_role` em tabelas futuras.
- Dados atuais: 18 produtos, 5 categorias, 3 zonas, 1 pedido e 1 item de pedido. Todos os 18 produtos estão em `price_cents=1412` (R$ 14,12), valor de teste e não preço comercial aprovado. Grupos/opções não tinham contagem verificada nesta consulta.
- Advisor: nenhuma finding de segurança com severidade warning/critical retornada; INFO inclui os 3 casos RLS sem policy e 7 índices não utilizados. Não remover índices automaticamente sem análise de carga/uso.

### Resultado e gates
**Estado técnico:** Admin restaurado no código, evento presente nas cinco operações relevantes e deploy Production READY alinhado ao commit atual.

**Ainda não aprovado para venda real.** Pendências:
1. Executar `npm run check` (lint + testes + build) e testes E2E; registrar resultados e commit/CI.
2. Testar login Admin com token válido sem registrar/expor token; validar GET e CRUD real de produto, grupo, opção e zona com alterações reversíveis.
3. Provar persistência e atualização imediata da vitrine pelo evento `turquia:catalog-updated` no browser.
4. Revalidar smoke `/api/health`, `/api/ready`, `/api/admin` sem token (esperado 401) e `/api/orders` (método/segurança esperados) a partir de ambiente com rede.
5. Corrigir e validar default ACLs de `supabase_admin`/`postgres` em migration controlada, sem quebrar funções e acesso do backend; rever privilégio DELETE/TRUNCATE de `service_role` e testar novamente.
6. Manter checkout Production desativado até aceite comercial, preços reais, isolamento Preview e E2E completo.

### O que não foi feito
- Nenhuma migration ou mudança SQL aplicada.
- Nenhum CRUD real executado nem pedido criado/alterado.
- Nenhum segredo revelado ou modificado.
- Lint/testes/build/E2E não executados.
- Smoke HTTP não validado diretamente por limitação de DNS do ambiente.
- Nenhuma liberação do checkout ou aprovação comercial.

---
## Sessão 25/12/2026 (BRT) — Restauração AdminPage e atualização do catálogo

### O que foi feito
1. Restaurado `src/pages/AdminPage.jsx` integralmente a partir do commit bom `b2eacf508109d4e10562e2c3b0ff4dcee13d71d6`, recuperando JSX completo e as quatro abas (Pedidos, Produtos, Opcionais e Entrega).
2. Adicionado `window.dispatchEvent(new Event('turquia:catalog-updated'))` após `setNotice(message)` em `createEntity`, `updateZone`, `updateGroup` e `updateOption`.
3. Preservado o disparo já existente em `updateProduct`; arquivo final contém exatamente cinco ocorrências do evento.
4. Escopo limitado ao arquivo AdminPage e a este registro operacional.

### Validação do conteúdo
- [x] Quatro abas presentes no JSX.
- [x] Exatamente 5 ocorrências de `turquia:catalog-updated`.
- [x] Sem placeholder ou texto de teste no final do arquivo.

### O que não foi feito
- [ ] Execução de lint, testes e build (não disponíveis nesta operação via GitHub API).
- [ ] Teste autenticado do Admin em produção.
- [ ] Teste funcional do evento na vitrine pública.

### Commit e deployment
Commit criado diretamente na branch `main` via GitHub API; verificar SHA e deployment após atualização.

---

# Registro operacional — Turquia Lanches

Regra permanente: em cada sessão ops, registrar **o que foi** e **o que não foi** feito.

---

## Sessão 25/12/2026 (BRT) — Auditoria do Admin e evento de atualização do catálogo

**Responsável:** lnpott  
**Assistente:** Grok

### O que foi feito
1. Auditado o estado atual do `src/pages/AdminPage.jsx` na `main` (commit `93f1be7`).
2. Confirmado que as funções `updateProduct`, `createEntity`, `updateZone`, `updateGroup` e `updateOption` contêm o `window.dispatchEvent(new Event('turquia:catalog-updated'))`.
3. Identificado que o arquivo está **quebrado/truncado**: o JSX de retorno termina com um placeholder e não contém as abas completas (produtos, opcionais, entrega, pedidos).
4. Documentação canônica (`ROADMAP.md` e `TURQUIA_AI_CONTEXT.md`) continua alinhada com o estado pós-#119/#120.

### O que não foi feito
- [ ] Restauração completa e íntegra do `AdminPage.jsx` (JSX das abas)
- [ ] Validação autenticada do Admin em produção
- [ ] Teste real do evento `turquia:catalog-updated` na vitrine pública
- [ ] Aceite comercial / substituição dos preços de teste

### Conclusão
O código das funções de atualização já dispara o evento, mas o arquivo na `main` está incompleto e não pode ser considerado operacional. Próxima ação obrigatória: restaurar o `AdminPage.jsx` completo (com as 4 abas) a partir de um commit anterior à série de pushes falhos e reaplicar apenas as linhas de `dispatchEvent`.

---

## Sessão 25/12/2026 (BRT) — Alinhamento da documentação canônica pós-#119/#120

**Responsável:** lnpott  
**Assistente:** Grok

### O que foi feito
1. Confirmado que as PRs #119 (painel completo) e #120 (validações de transição, categoria, image_url e edição inline) estão mergeadas e o deploy de Production está no commit `b2eacf5` (READY, gru1).
2. Atualizados `ROADMAP.md` e `TURQUIA_AI_CONTEXT.md` para refletir o estado real do Admin ampliado.
3. Documentação canônica agora aponta corretamente o próximo gate: validação autenticada completa do Admin (CRUD de produtos, opcionais, zonas, status de pedidos e WhatsApp).

### O que não foi feito
- [ ] Teste manual autenticado completo no `/admin` com `ADMIN_TOKEN` válido
- [ ] Criação/edição reversível de opcionais e zonas
- [ ] Aceite comercial / substituição dos preços de teste (R$ 14,12)

### Conclusão
Infraestrutura e implementação do Admin estão avançadas. O risco atual é liberar funcionalidades sem a validação autenticada e sem dados comerciais reais. Próxima ação produtiva: executar o checklist de validação do Admin e registrar evidências aqui.

---

## Sessão 20/12/2026 (BRT) — Hardening e conclusão do Admin (`feat/admin-panel-completion`)

### O que foi feito
1. `api/admin.js`: adicionadas validações de `ORDER_TRANSITIONS` para status de pedidos, validação de `category_id` existente em `categories`, e validação de `image_url` (`http://`, `https://` ou `/...`).
2. `src/pages/AdminPage.jsx`: substituído `window.prompt` na edição de zonas de entrega por formulário inline (`description`, `max_radius_km`, `fee_cents`).
3. Validados `npm run lint` (0 erros), `vitest run tests/admin-api.test.js tests/admin-validation.test.js` (25/25) e `npm run build` (`vite build && npm run audit:demo-leak`).

---

## Sessão 20/12/2026 (BRT) — Painel Admin completo (`feat/admin-complete-panel`)

### O que foi feito
1. Expandida `api/admin.js` com suporte completo a `GET`, `POST` e `PATCH` validados para `products`, `product_option_groups`, `product_options`, `delivery_zones` e `orders`, mantendo `ADMIN_TOKEN` (`timingSafeEqual`) e `SUPABASE_SERVICE_ROLE_KEY` apenas no servidor.
2. Adicionado `buildCustomerStatusWhatsAppUrl` em `src/services/whatsappOrder.js` com templates manuais (`wa.me`) para `confirmed`, `preparing`, `dispatched`, `delivered` e `cancelled`.
3. Expandida `src/pages/AdminPage.jsx` com 4 abas (`Pedidos`, `Produtos`, `Opcionais`, `Entrega`), criação e edição sem SQL, e botão **Notificar Cliente** por pedido.
4. Validados `npm run lint` (0 erros), `vitest run tests/admin-api.test.js tests/admin-validation.test.js` (25/25) e `npm run build` (`vite build && npm run audit:demo-leak`).
5. Corrigido `handleLogin()` em `AdminPage.jsx` com `normalizeAdminData()` (eliminando crash de `undefined.length` no CI), adicionada verificação de erro para todas as tabelas no `GET /api/admin`, validação `min_selection <= max_selection` no `PATCH` de grupos e edição visual de taxa/raio nas zonas de entrega.
6. **Notas registradas (sem alteração nesta PR):** (a) notificação WhatsApp ao cliente é manual via link `wa.me` (sem envio automático via API); (b) 15 vulnerabilidades reportadas pelo `npm ci` no CI ficam anotadas para auditoria de dependências separada; (c) validação de esquema HTTP/HTTPS em `image_url`, transições estritas de status de pedidos e zonas por CEP ficam anotadas como melhorias futuras.

---

## Sessão 20/12/2026 (BRT) — Merge PR #118, Production Ready e Auditoria do Admin

### O que foi feito
1. Integrada PR #118 (`34c660e`): botão WhatsApp por pedido no `/admin`, descrição de envio completo no `CheckoutPage.jsx` e passo a passo no `ROADMAP.md`.
2. Confirmado deploy automático de Production na Vercel (`turquia-marica-pghftv4xn-lnpotts-projects.vercel.app`, `Ready`).
3. Smoke Production aprovado: `/api/health` (`200`), `/api/ready` (`200`, `checkoutEnabled: false`), `/api/admin` sem token (`401`), `/api/orders` GET (`405`).
4. Auditado `/admin` (`AdminPage.jsx` + `api/admin.js`): pronto para teste (login `ADMIN_TOKEN`, pedidos/status, produtos `price_cents`/`status`, botão WhatsApp, auto-refresh 30s); gaps identificados (gestão de opcionais, zonas de entrega e criação/edição de nome/descrição/foto de produtos).

### O que não foi feito
- [ ] Teste manual autenticado no `/admin` com `ADMIN_TOKEN` válido

---

## Sessão 19/12/2026 (BRT) — Consolidação unificada + P1 admin parcial (#116 mergeada)

**Responsável:** `lnpott`  
**Assistente:** Grok  
**Horário:** ~02:40–04:17 -03

### Baseline unificado (evidência)

| Item | Valor | Evidência |
|------|-------|-----------|
| `main` pós-#116 | `84fd35d` (squash de #116 sobre `81bf65e`) | GitHub merge |
| Production | `dpl_8dqeQ9JTtuKUkQpvozRAHK3tKzur` READY, SHA **`84fd35d`** (= main) | Vercel API 19/12 ~04:17 |
| PR #116 | merged, quality **success** | GitHub Actions |
| Issue #114 | open (P1 autenticado pendente) | GitHub |
| `/api/health` | 200 | curl |
| `/api/ready` | 200, checkoutEnabled=false, publicCatalog=ok, publicOrders=blocked, serverAdmin=ok | curl |
| `/api/admin` sem token | 401 (GET e PATCH) | curl |
| Unit tests / lint / build | 123/123; 0 errors; build limpo | npm ~04:17 |
| Migrations no repo | 11 arquivos | `supabase/migrations` |

### Supabase — já consolidado (GPT/Codex + migrations; **não reexecutar**)

- Projeto `sxpsewnfgpkppqivzvcc` ACTIVE_HEALTHY (baseline documentado)
- Ledger: init → delivery_zones → create_order_rpc → grants → option snapshots → hardening → revoke catalog writes → disable order creation → revoke service_role inserts → **enable_order_creation_rpc**
- RPC `create_order(jsonb)`: EXECUTE para `service_role`; anon/authenticated sem EXECUTE
- Pedidos: sem grants diretos para anon/authenticated; service_role sem INSERT direto
- Catálogo: SELECT público; writes anon/authenticated revogados
- Dados: 18 produtos `price_cents=1412` (teste), 5 categorias, 3 zonas, 1 pedido histórico
- Riscos residuais: default ACL `supabase_admin`; DELETE/TRUNCATE em service_role; isolamento Preview não comprovado

**Nenhuma migration aplicada nesta sessão Grok.**

### O que foi feito (Grok 19/12)

1. Smoke Production unauthenticated (health/ready/admin 401/home).
2. `ADMIN_TOKEN` existe na Vercel (sensitive); valor não legível pelo conector.
3. Código admin + 123 testes + lint + build OK.
4. PR #116 mergeada (`84fd35d`); Production alinhada ao mesmo SHA.
5. Docs canônicas + este REGISTRO unificados (PR #117).

### O que não foi feito

- GET/PATCH autenticado no `/admin` (token só no Dashboard)
- Preços comerciais, pedidos, checkout
- Correção default ACL neste ambiente
- Prova formal de isolamento Preview

### Procedimento manual restante (P1 autenticado — 2 min)

1. Vercel → Environment Variables → revelar `ADMIN_TOKEN` (só na tela).
2. https://turquia-marica.vercel.app/admin → autenticar.
3. GET produtos/pedidos; PATCH status produto teste → restaurar; logout/401.
4. Registrar evidências **sem** token neste REGISTRO.

### Conclusão

Estado unificado: `main` = Production = `84fd35d`. Supabase operacional (trabalho GPT anterior). P1 autenticado é o próximo gate humano. Checkout desligado. Custo R$ 0.

---

## Índice do histórico pré-19/12

Texto integral em `git show 81bf65e:documentacao/REGISTRO-OPERACIONAL.md`.

| Período | Temas |
|---------|--------|
| 12/12/2026 | Preview checkout; WhatsApp; RPC reabilitada; plano P0–P5; grants/ACL |
| 11/12/2026 | `/api/ready`; PRs #96–#99; probes RPC; kill switch; opções |
| 05/12/2026 | Fase A/B; Prioridade 1; GROK-00/01 auditoria Supabase |


---

## Tarefa DOC-AGE2 — Revisão e consolidação documental — 28/12/2026 (BRT)

### Identificação
- Solicitante: usuário do projeto.
- Agente de análise: ChatGPT.
- Agente executor: ChatGPT via conector GitHub.
- Modelo/versão: GPT-6.
- Ferramenta/ambiente: GitHub conectado; alterações somente na branch `docs/agent-readonly-improvement-review`.
- Revisor humano: responsável pelo projeto.
- Branch / commit inicial: `docs/agent-readonly-improvement-review`; baseline consultado antes das alterações.

### Objetivo e diagnóstico inicial
- Objetivo: reduzir duplicidade documental, preservar material histórico útil, remover instruções obsoletas e referenciar `documentacao/AGE2.md` no README principal.
- Estado confirmado: README já aponta as fontes canônicas e diretórios de auditoria/histórico; o índice de histórico lista seis documentos retirados em 28/12; `AGENTS.md` ainda contém uma seção operacional antiga que manda ler um plano já retirado e contradiz o ROADMAP atual; a auditoria Supabase de 12/12 está fora do diretório padronizado de auditorias e contém snapshot anterior às verificações posteriores.
- Escopo / restrições: documentação apenas; preservar evidências; não tocar em código, banco, configurações, produção ou dados; não alterar `main` nem fazer merge/deploy.

### Plano prévio
1. Revisar README, AGENTS, ROADMAP, handoff, registro operacional, checklist, decisões, manual Admin, índice de histórico e auditorias datadas.
2. Corrigir referências obsoletas e numeração duplicada em AGENTS.
3. Padronizar a localização da auditoria Supabase de 12/12 dentro de `documentacao/auditorias/`, sem apagar seu conteúdo.
4. Referenciar AGE2 no README como protocolo temporário read-only, identificando a branch onde está.
5. Atualizar índice histórico e registrar execução/evidências.
- Critérios de aceite: fontes atuais sem instrução contraditória; documentos históricos identificados como snapshots não vigentes; README aponta AGE2 sem apresentá-lo como fonte de status; nenhum arquivo funcional/serviço alterado.
- Testes previstos: fetch de verificação de cada arquivo alterado e conferência de caminhos/links textuais.
- Riscos / autorizações: nenhuma exclusão definitiva; movimentação documental por cópia verificada seguida de remoção do caminho duplicado; nenhuma escrita fora do GitHub nesta branch.

### Estado inicial
- Execução ainda não iniciada; este registro documenta o plano prévio.

### Execução real — conclusão da Tarefa DOC-AGE2

- Removida de `AGENTS.md` a seção antiga que obrigava a leitura de `documentacao/PLANO-EXECUCAO-2026-12-11.md`, arquivo já retirado do conjunto ativo e substituído pelo ROADMAP. O protocolo de rastreabilidade foi renumerado como seção 23, eliminando a duplicidade de numeração.
- Atualizado o README principal da branch para indexar `documentacao/AGE2.md`, com aviso explícito de que o roteiro é temporário, read-only e ainda está na branch de revisão, não na documentação publicada da `main`.
- Movido `documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md` para `documentacao/auditorias/AUDITORIA-SUPABASE-P0-2026-12-12.md`. O blob SHA do conteúdo foi preservado (`96e8944a8f07a25c0d28fc3ff313a9e3e5c3760e`); apenas o caminho mudou. O caminho antigo foi removido.
- Atualizado `documentacao/historico/README.md` para explicar por que a auditoria de 12/12 foi arquivada como snapshot histórico, registrar a auditoria de 05/12 e esclarecer que relatórios datados não devem ser fundidos nem tratados como status atual.
- Commits por etapa: plano `fa10918c8f8b678507b88cbc8fb50250ee1c0e9d`; AGENTS `aa5223b4a10fdd8aeed19a4147e4fb0714292a3c`; README `0cf0fa8429d974b5d1844b1fb52401b04c1d6c2c`; índice histórico `dcf671faebd85e4626db51a386cc44f4197ca17a`; cópia da auditoria `24cec78ee615223e92c8489e973c4515dd51718f`; remoção do caminho antigo `93ae1a90d7fb224588a3448033321f0c20ac4f2e`.

### Validação e evidência

- Fetch posterior confirmou README com referência a AGE2 e ressalva de branch; AGE2 presente; AGENTS sem referência ao plano removido e com seção 23; índice histórico atualizado; auditoria presente no diretório padronizado com o mesmo blob SHA; caminho antigo retorna NOT_FOUND.
- Nenhum arquivo de código, migration, configuração, dado Supabase, projeto Vercel ou deployment foi alterado.
- Lint, testes e build não executados: alterações exclusivamente documentais via GitHub.

### Estado final

- Resultado: PARCIAL até revisão humana/integração da branch; consolidação documental desta branch concluída e verificada.
- Commit / push / PR / deploy: commits GitHub criados diretamente na branch `docs/agent-readonly-improvement-review`; nenhum PR, merge ou deploy criado/executado nesta tarefa.
- Pendências / riscos: AGE2 e as atualizações do README/AGENTS/índice permanecem fora da `main` até revisão e integração autorizada. O estado atual deve continuar sendo lido do ROADMAP e das verificações remotas recentes.
- Próximo passo autorizado: revisão do diff documental e decisão humana sobre PR/merge.
- Registro atualizado por: ChatGPT (GPT-6), 28/12/2026 (BRT).
