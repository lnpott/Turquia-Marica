# Consolidação operacional pós-Gemini — 12/12/2026


## Auditoria técnica complementar — 12/12/2026 (BRT)

> Esta auditoria complementa e prevalece sobre afirmações históricas abaixo quando houver divergência. Consultas ao Supabase e à Vercel foram somente leitura; nenhuma credencial foi descriptografada.

### Supabase: estado efetivo
- Projeto sxpsewnfgpkppqivzvcc: ACTIVE_HEALTHY.
- Ledger remoto: 11 migrations, incluindo 20261212063819_enable_order_creation_rpc.
- Contagens SQL: 18 produtos, 5 categorias, 3 zonas de entrega e 1 pedido histórico.
- Todos os 18 produtos têm price_cents = 1412 (R$ 14,12). É dado de teste, não preço comercial aprovado.
- As oito tabelas de negócio estão com RLS habilitado.
- anon e authenticated não aparecem nos grants diretos das três tabelas de pedidos (orders, order_items, order_item_options).
- service_role tem privilégios administrativos nessas tabelas, incluindo SELECT/UPDATE/DELETE/TRUNCATE, mas não INSERT direto. A criação é feita pela RPC.
- public.create_order(jsonb) é SECURITY DEFINER, com search_path vazio. ACL efetiva: postgres e service_role têm EXECUTE; anon e authenticated não têm EXECUTE.
- A migration 20261212063819_enable_order_creation_rpc reabilitou EXECUTE para service_role. Isso não é exposição pública, mas significa que a camada backend pode criar pedidos se seu gate server-side permitir.
- Default ACL de objetos futuros criados por supabase_admin continua excessivamente permissivo: concede privilégios amplos a anon e authenticated para tabelas, sequences e funções no schema public. A sessão postgres não é membro de supabase_admin; não foi tentada elevação nem alteração.
- Advisors: nenhum finding em Health; Security retornou somente INFO sobre RLS sem policy nas três tabelas de pedidos (compatível com o modelo backend-only atual); Performance retornou cinco índices não utilizados, também INFO. Não remover índices sem análise de carga e plano.

### Vercel: ambientes e deployments
- Projeto turquia-marica: Node.js 22.x.
- Variáveis consultadas apenas por metadados, sem descriptografar valores.
- Production: VITE_CHECKOUT_ENABLED=false e CHECKOUT_ENABLED=false; ambos documentados como gates do frontend e da API.
- Preview: ambos estão configurados como true; também existem SUPABASE_SERVICE_ROLE_KEY, VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no escopo Preview. O destino do Supabase de Preview não foi validado pelo valor da URL nesta auditoria. Antes de criar pedidos de teste, confirmar que Preview aponta para banco isolado; se apontar para o projeto principal, pedidos de teste podem gravar dados na base real.
- Production deployment dpl_Frf1341tNxJBaqfoJTbPD8WBjh3a: READY, commit ca475dd9971b8e14cf24282cf503dab50b532082, região iad1, aliases de produção ativos.
- Preview da PR #111 dpl_CMDBZLRAbAuv29SPe1WAFhsuX1vB: READY no commit 46348074bd8b9d7414439569fce6b436c1f0571e, região gru1. Check Vercel da PR #111: success. Este deployment é Preview, não Production.
- O deployment anterior da PR #111 dpl_7DcYN5vPwo134q6riru6s8fboC1T foi CANCELED; não representa o estado final da PR.
- O deployment Production ainda usa iad1; a região gru1 foi confirmada no Preview, não na Production.

### GitHub / PR #111
- PR #111 permanece aberta, mergeável e não integrada.
- A revisão Codex identificou finding P2: TURQUIA_AI_CONTEXT.md mantinha checkpoint antigo e contradizia o estado de Production. Esta atualização sincroniza o handoff e resolve a divergência documental.
- O commit da PR possui check Vercel success; a PR continua sendo somente documentação.
- Nenhum teste de PATCH administrativo autenticado ou sincronização visual foi executado nesta auditoria.

### Riscos e ações pendentes
1. P1 — Isolamento de Preview: confirmar que VITE_SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY de Preview apontam para projeto isolado antes de qualquer teste que crie pedidos. Até confirmar, não testar criação de pedido em Preview.
2. P1 — Default ACL: corrigir default privileges de supabase_admin por via administrativa suportada, com migration/registro apropriado e validação posterior. Não tentar contornar membership.
3. P2 — Menor privilégio: avaliar remoção de DELETE/TRUNCATE desnecessários para service_role nas tabelas de pedidos, após verificar dependências administrativas e planejar rollback.
4. P2 — Admin: validar autenticação e PATCH controlado com credencial fornecida pelo responsável; confirmar persistência e atualização da vitrine. Não alterar preço comercial real.
5. P2 — Produção Vercel: confirmar região gru1 em deployment Production futuro, quando permitido pela cota, sem forçar build ou upgrade.
6. P3 — Loja: confirmar preços oficiais, opcionais, taxas, zonas, horários e aceite operacional.

### Salvaguardas mantidas
- Nenhum pedido foi criado; nenhuma tabela/dado foi alterado.
- Nenhum preço ou produto foi alterado.
- Nenhuma migration foi aplicada nesta auditoria.
- Nenhuma variável foi descriptografada ou modificada.
- Checkout Production permanece desativado.
- Nenhum plano pago/recurso adicional foi contratado.

## Decisão consolidada de catálogo e preços

- A fonte única e oficial do preço vigente é `public.products.price_cents` no Supabase.
- O painel autenticado `/admin` é o único canal autorizado para alterar preços. A alteração deve persistir no Supabase pelo PATCH administrativo e refletir na vitrine sem novo deploy.
- A vitrine atualiza o catálogo por polling a cada 15 segundos enquanto a aba está visível, ao recuperar foco/visibilidade e após evento emitido pelo painel.
- Não criar preço provisório/aprovado/pendente, múltiplas tabelas de preço ou histórico comercial paralelo.
- A pesquisa de concorrentes de Maricá é somente referência contextual. Não copiar preços automaticamente nem alterar os 18 produtos com base nela.
- Os valores de R$ 14,12 atualmente observados são dados de teste, não preços comerciais aprovados.
- Nenhum preço comercial deve ser alterado sem confirmação do responsável da loja.

## Estado técnico confirmado nesta consolidação

### GitHub
- Repositório: `lnpott/Turquia-Marica`.
- Branch principal: `main`.
- Commit mais recente observado: `ca475dd9971b8e14cf24282cf503dab50b532082`.
- Quality #347: sucesso no commit `ca475dd`.
- PR #105 integrada; PR #104 supersedida e conteúdo documental incorporado à #105.

### Supabase
- Projeto `sxpsewnfgpkppqivzvcc`: `ACTIVE_HEALTHY`.
- Dados preservados na última auditoria: 18 produtos, 5 categorias, 3 zonas de entrega e 1 pedido histórico.
- RLS permanece habilitado e as políticas/grants públicos mantêm pedidos protegidos.
- A única fonte de preço continua sendo `products.price_cents`.
- Risco residual de default privileges associados a `supabase_admin` permanece documentado; a sessão conectada não possui membership administrativo suficiente para corrigi-lo. Não tentar elevação de privilégios.

### Vercel
- Projeto: `turquia-marica`.
- Deployment Production observado: `dpl_Frf1341tNxJBaqfoJTbPD8WBjh3a`, READY, commit `ca475dd9971b8e14cf24282cf503dab50b532082`.
- Alias: `https://turquia-marica.vercel.app`.
- Configuração do projeto atualizada para Node.js `22.x` e região de Serverless Functions `gru1`. O deployment READY observado ainda é o artefato anterior à atualização da região; é necessário confirmar a região efetiva em um deployment posterior, sem provocar build pago ou contornar limites do plano.
- O objeto de configuração consultado confirmou `nodeVersion=22.x`; a região `gru1` foi enviada na atualização do projeto, mas não foi possível confirmá-la no detalhe do deployment publicado.

## O que foi feito nesta consolidação
- Reunidas as decisões de preço único, a pesquisa de mercado e os resultados de auditoria de GitHub, Supabase e Vercel.
- Registrado o deployment Production observado e a configuração de runtime/região enviada ao projeto.
- Mantidas as salvaguardas: sem alteração de preços/produtos/pedidos, sem alteração de migrations ou secrets, sem upgrade de plano e sem ativação de checkout.

## O que não foi comprovado / não foi feito
- Não foi executado PATCH autenticado de preço no painel nesta sessão; portanto, não declarar a edição autenticada e a persistência ponta a ponta como validadas.
- Não foi validado visualmente, em navegador autenticado, o reflexo de uma alteração real na vitrine.
- Não foram confirmados preços oficiais, opcionais, taxas, áreas de entrega, horários ou demais dados comerciais pela loja.
- Não foi criada ordem de teste nem alterado o pedido histórico.
- Não foram lidos nem alterados segredos.
- Não foi corrigido o default ACL residual de `supabase_admin`.
- Não foi comprovada a região efetiva `gru1` no deployment atualmente publicado.

## Próximos passos, na ordem segura

1. Validar o acesso ao `/admin` com credencial fornecida pelo responsável, sem expor ou registrar o token.
2. Em ambiente controlado, fazer PATCH de um valor de teste autorizado, confirmar persistência em `products.price_cents` e confirmar atualização da vitrine. Reverter o valor de teste ao final, também com autorização.
3. Confirmar com a loja preços oficiais, disponibilidade, opcionais, taxas/zonas de entrega, horários e fluxo operacional.
4. Resolver o default ACL de `supabase_admin` somente por via administrativa suportada, com análise de impacto e rollback.
5. Após novo deployment permitido pelo plano, verificar Node 22 e região efetiva das funções, além dos endpoints read-only.
6. Manter checkout desativado até conclusão dos testes integrados e aceite comercial explícito.

## Salvaguardas permanentes

- Não usar a pesquisa de mercado como tabela automática de preços.
- Não alterar os 18 produtos nem os dados históricos sem autorização.
- Não habilitar checkout, RPC de criação de pedido ou INSERT direto em pedidos sem revisão de segurança, testes e aceite comercial.
- Não criar recursos pagos nem fazer upgrade de plano.
- Não declarar painel autenticado, PATCH, persistência ou sincronização visual como validados sem evidência funcional.

### Limite da validação HTTP nesta sessão
- O conector Vercel confirmou metadados de deployments e regiões, mas não oferece uma ação HTTP genérica para executar smoke requests.
- Tentativas de abrir os endpoints públicos pelo leitor web não conseguiram acessar o host. Portanto, não declarar /, /api/health ou /api/ready como testados nesta sessão. Os códigos HTTP registrados em seções históricas pertencem às respectivas datas/deployments anteriores.
- A PR #111, commit 8cc324f, está com check Vercel SUCCESS e deployment Preview READY em gru1. Isso valida build/deployment da branch documental, não endpoints de produção nem integração funcional.
