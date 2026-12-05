# Auditoria técnica — 04/12/2026

## Escopo e método

Auditoria somente leitura do repositório GitHub, estado das PRs, workflows recentes, código administrativo/pedidos, migration de seed e tentativa de consulta ao Supabase e Vercel. Nenhuma alteração foi aplicada ao banco, aos preços, aos pedidos, aos segredos ou à produção.

**Limitação importante:** a consulta SQL ao projeto Supabase `sxpsewnfgpkppqivzvcc` falhou nesta execução com `Database is possibly not accessible at the moment`. Portanto, os dados de catálogo, grants, policies, funções e histórico de migrations anteriormente observados em 29/11 não foram reconfirmados em 04/12. Devem ser tratados como último baseline conhecido, não como estado atual certificado.

## Estado do GitHub

- Repositório: `lnpott/Turquia-Marica`
- Branch: `main`
- HEAD consultado: `b8704cb54c6e927d696db00cd2868cd29293a306`
- Quality do commit: sucesso — workflow run [46317884789](https://github.com/lnpott/Turquia-Marica/actions/runs/46317884789)
- Pages build/deployment: sucesso — workflow run [46317883942](https://github.com/lnpott/Turquia-Marica/actions/runs/46317883942)

### Situação das PRs

| PR | Estado GitHub | Merge real | Conclusão |
|---|---|---|---|
| #66 | Aberta, draft | Não | Hardening de RLS/checkout/seed ainda não integrado |
| #69 | Fechada | Não (`merged_at=null`) | Não presumir que correções de payload foram incorporadas |
| #71 | Fechada | Não (`merged_at=null`) | Registro documental da PR não foi integrado por essa PR |
| #72 | Fechada | Sim, 29/11 | Correção de IDs textuais integrada no commit atual |

PR #69 foi fechada em 29/11 sem merge. PR #71 também foi fechada sem merge. Não tratar o campo `merge_commit_sha` isoladamente como prova de merge; o indicador conclusivo é `merged_at`.

## Achados verificáveis no código da main

### 1. Migration de seed sobrescreve preço — alta prioridade

Arquivo: `supabase/migrations/20261128120000_align_products_menu_seed.sql`.

O bloco `ON CONFLICT (id) DO UPDATE` inclui `price_cents = EXCLUDED.price_cents` e define valor de seed 2990. Se essa migration/seed for reaplicada em contexto que execute o upsert, pode sobrescrever preço editado pelo painel. Isso viola a regra operacional pretendida de que o painel autenticado seja o único caminho de edição de preço.

**Ação:** corrigir o upsert para preservar `products.price_cents` em conflitos e criar teste que prove que uma reexecução de seed não altera preço já existente. Não executar migration ou seed em produção antes da correção e revisão.

### 2. API administrativa

Arquivo: `api/admin.js`.

Confirmado no código:
- exige `ADMIN_TOKEN` e responde 401 quando não confere;
- utiliza `SUPABASE_SERVICE_ROLE_KEY` apenas no backend;
- PATCH de produto permite somente um campo por requisição, `price_cents` ou `status`;
- preço deve ser inteiro entre 0 e 1.000.000 centavos;
- IDs de produto passam por `isValidProductId`, IDs de pedido por `isValidOrderId`;
- a edição efetiva grava em `products` via Supabase.

**Pendente:** teste de integração do GET/PATCH com mock confiável do Supabase, incluindo autorização ausente/inválida, ID inexistente, preço inválido, status inválido e confirmação de que nenhum outro campo pode ser alterado. Não testar token real nem documentar/alterar seu valor.

### 3. API de pedidos

Arquivo: `api/orders.js`.

Confirmado no código:
- valida payload antes de chamar RPC;
- usa service role no backend;
- chama `create_order`;
- converte resposta RPC para formato de API;
- retorna 200 para replay e 201 para pedido novo;
- não registra payload, headers ou chaves nos logs.

**Pendente:** revisão SQL da RPC e testes de integração para cardinalidade de opcionais, limites numéricos, duplicidade, concorrência de idempotência e equivalência do snapshot retornado em replay. A consulta SQL atual não foi possível, portanto nenhuma conclusão nova sobre a implementação remota da RPC é certificada nesta auditoria.

### 4. Seed e fonte única de preços

Os documentos de preço na main registram 18 produtos com valor fictício de R$ 14,12 em 29/11, mas a leitura atual do banco falhou. Assim, o valor continua sendo o último valor documentado, não uma confirmação remota em 04/12.

A arquitetura documentada continua sendo:
- Supabase `products.price_cents` como fonte única de leitura;
- painel `/admin` como único caminho autorizado de escrita;
- site, sacola e checkout somente leitores;
- pedido mantém snapshot histórico;
- `ADMIN_TOKEN` fora de escopo.

## Supabase — estado e pendências

A tentativa de executar SQL read-only falhou por indisponibilidade/acessibilidade do banco. Não foram executados UPDATE, DDL, migrations, repair ou alterações de permissões.

Último baseline previamente registrado em 29/11 (não reconfirmado nesta rodada):
- grants amplos para `anon` e `authenticated`;
- policies permissivas em categorias/produtos/opcionais;
- tabelas de pedidos sem policies próprias;
- `handle_updated_at` com search_path não fixado;
- duas FKs sem índices de cobertura;
- migration de alinhamento de seed ainda precisava ser conciliada com histórico remoto.

**Ação obrigatória ao recuperar conexão:** repetir consultas read-only de grants, RLS, policies, funções, índices, advisors e histórico de migrations antes de elaborar/aplicar qualquer migration corretiva.

## Vercel

- O cartão de deployments consultado foi aberto, mas a execução não retornou metadados textuais suficientes nesta rodada para registrar um novo SHA/status de produção com precisão.
- A consulta de erros de runtime para a janela de sete dias retornou “No runtime errors found”.

A ausência de erros agregados não substitui teste funcional de checkout, admin ou pedido.

## Plano corretivo atualizado

1. Recuperar acesso de leitura ao Supabase e reconfirmar baseline real.
2. Corrigir migration/seed para nunca sobrescrever `price_cents` de produto existente.
3. Testar que somente PATCH autenticado do painel altera preço.
4. Reabrir/substituir PR de integridade de pedidos (a #69 foi fechada sem merge) e completar revisão SQL da RPC.
5. Reconciliar PR #66, remover conflito, retirar draft após revisão, validar policies/grants em staging e CI.
6. Adicionar índices das FKs somente após confirmar ausência e impacto.
7. Executar testes integrados em staging e auditoria pós-deploy.

## Restrições preservadas

- Nenhuma alteração de preço, pedido ou dado pessoal.
- Nenhuma migration aplicada.
- Nenhuma alteração em `ADMIN_TOKEN` ou outros segredos.
- Nenhum pedido de teste criado.
- Nenhuma alteração de produção.

## Resultado

**Auditoria parcial concluída.** A main e seus workflows foram verificados; os riscos de seed e a situação real das PRs foram confirmados. A auditoria do estado remoto do banco permanece inconclusiva por indisponibilidade do conector Supabase. Não liberar correções de banco em produção com base em dados antigos.


## Atualização complementar — infraestrutura, PRs e documentação (04/12/2026, 21:48 BRT)

Esta seção complementa a auditoria inicial com a leitura direta do estado atual dos conectores GitHub, Vercel e Supabase. Ela não altera a conclusão de que a auditoria remota do banco está inconclusiva.

### Vercel — evidências atuais

- Projeto: `turquia-marica` (`prj_7POeJLsuXiscd9oFqOGwLsQnjogZ`).
- Deployment de produção consultado: `dpl_AJYom439VEMbMmpgfSyXooiYUq9g`, estado `READY`, target `production`, commit `b8704cb54c6e927d696db00cd2868cd29293a306` (merge do PR #72).
- A URL pública `https://turquia-marica.vercel.app/` respondeu HTTP 200. Isso comprova entrega do shell da aplicação, não funcionamento integrado de catálogo, checkout ou administração.
- O preview da branch `audit/registro-2026-12-04` estava `READY` no deployment `dpl_egXTUc9toVvcL1mdsci9AbgDW8m6`, sem target de produção.
- Consulta agregada de runtime errors na janela de sete dias: nenhum erro encontrado. Isso não substitui testes funcionais.
- Variáveis cadastradas, sem descriptografar valores: `ADMIN_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` nos ambientes Production, Preview e Development. As variáveis Google Maps/Places consultadas estão em Production e Preview. A presença cadastrada não comprova que o serviço de destino esteja disponível.
- Divergência de runtime: `package.json` declara Node `22.x`, enquanto a configuração do projeto Vercel informa `24.x`. Os builds consultados passaram, mas a configuração deve ser alinhada deliberadamente para evitar diferença entre desenvolvimento, CI e produção.

### Supabase — estado observado

- `get_project` retornou status `INACTIVE` para `turquia-lanches` (ref `sxpsewnfgpkppqivzvcc`), PostgreSQL 17.12.
- `list_tables` falhou por banco inacessível; `list_migrations` terminou em timeout; os checks de segurança, performance e health ficaram indisponíveis porque o projeto não está ativo.
- Portanto, neste momento não é possível confirmar catálogo, preços, pedidos, grants, RLS, policies, RPC ou histórico remoto de migrations.
- Não restaurar/reativar o projeto automaticamente nesta auditoria. Primeiro confirmar com o responsável se a inatividade é intencional e obter autorização para a operação, que pode ter implicações de cobrança.

### PRs e validação

- PR #73 (este registro): aberta, branch `audit/registro-2026-12-04`, dois commits à frente da `main`; Quality run #198 concluiu com sucesso, incluindo `npm run check` e Playwright E2E no Chromium.
- PR #66: continua aberta em draft, mas divergiu da `main` atual: 10 commits à frente e 22 atrás; `mergeable=false` na consulta. O Quality run #181 passou em `npm run check`, mas falhou no E2E: 42 testes passaram e dois falharam no seletor que esperava nove ocorrências de `R$ 29,90`, encontrando dez porque o aviso de preço de referência também contém esse texto. É necessário atualizar a branch sobre a main atual e corrigir/escopar a asserção antes de considerar o PR pronto.
- O PR #66 contém uma correção candidata para o risco de seed em **ambos** os caminhos: `supabase/migrations/20261128120000_align_products_menu_seed.sql` e `supabase/scripts/apply_remote_full.sql`. A correção ainda não está na main.
- O PR #66 também contém a proposta de bloquear o checkout enquanto `remoteConfirmed` não for verdadeiro. Na main, `CheckoutPage` não verifica diretamente o estado `provisional`/confirmação remota; a proteção atual depende de catálogo e zona válidos. Essa proteção deve ser mantida e validada antes de qualquer lançamento.
- PR #69 e #71 continuam fechadas sem merge; PR #72 está integrada.

### Riscos e inconsistências documentais adicionais

1. O risco de sobrescrita de preço não está apenas na migration: o script remoto `supabase/scripts/apply_remote_full.sql` também contém `price_cents = EXCLUDED.price_cents` na main. Os dois arquivos precisam ser corrigidos em conjunto. O PR #66 já propõe essa alteração, ainda não integrada.
2. `README.md` ainda descreve uma revisão de 22/11 e afirma que a vitrine não mostra o menu local quando a leitura Supabase falha. Isso diverge do `useCatalog.js` atual, que mantém uma vitrine local explicitamente provisória.
3. `GUIA.md` ainda usa como base o commit `53bdc06` de 22/11 e descreve a troca para catálogo remoto como dependente de `image_url`; o código atual pode usar produtos remotos e completar imagens com os arquivos locais.
4. `documentacao/PROXIMOS-PASSOS.md` afirma que `ADMIN_TOKEN` foi mantido inalterado, mas a descrição da variável na Vercel e o registro do PR #63 dizem que o token foi rotacionado em 29/11. Não divulgar nem tentar recuperar o valor; alinhar apenas o histórico documental.
5. O estado de preços fictícios de R$ 14,12 para 18 produtos é somente o último valor documentado em 29/11. Como o Supabase está INACTIVE, não é confirmação do valor atualmente armazenado.

### Prioridade operacional revisada

1. Confirmar se o Supabase está intencionalmente inativo e obter autorização para restaurá-lo, se necessário.
2. Quando estiver acessível, executar novamente a auditoria read-only de tabelas, dados, grants, RLS, policies, funções, índices, advisors e migrations.
3. Atualizar a branch do PR #66 sobre a main atual; corrigir o E2E e revisar a migration/script de seed e o bloqueio do checkout.
4. Só depois de revisão e staging, decidir sobre migrations de hardening. Não aplicar SQL, seed ou migration em produção com o banco indisponível ou com histórico divergente.
5. Atualizar README/GUIA e corrigir a divergência documental do ADMIN_TOKEN e do Node runtime.
6. Validar PATCH administrativo, idempotência e pedido ponta a ponta em ambiente controlado, sem criar pedido real sem autorização operacional.

Nenhuma restauração do Supabase, alteração de variável Vercel, migration, alteração de preço, pedido de teste ou mudança de produção foi executada nesta atualização.


## Atualização de verificação Vercel e CI — 04/12/2026, 22:05 BRT

Esta atualização substitui qualquer interpretação anterior de que HTTP 200 em `/api/health` representa health check funcional.

### Vercel — estado confirmado nesta nova consulta

- Projeto `turquia-marica`, framework Vite, Node runtime configurado como `24.x`.
- Deployment mais recente do projeto: `dpl_7rRtGt2TGhMA4Gs6f6kKtAp3gfU7`, branch `audit/registro-2026-12-04`, commit `10db41260a5305374954725297aae63b88642f15`, estado `READY`, sem target production.
- Deployment de produção: `dpl_AJYom439VEMbMmpgfSyXooiYUq9g`, branch `main`, commit `b8704cb54c6e927d696db00cd2868cd29293a306`, estado `READY`, target `production`.
- Homepage de produção e homepage do preview responderam HTTP 200 com HTML da aplicação. O bundle do preview é diferente do bundle de produção, confirmando que o preview contém o build da branch de auditoria.
- Consulta Vercel de erros agregados na janela de sete dias: nenhum runtime error encontrado.
- Variáveis principais presentes nos ambientes Production, Preview e Development: `ADMIN_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Variáveis Google Maps/Places verificadas em Production e Preview. Valores não foram descriptografados nem exibidos.

### Achado novo — rota /api/health não existe

- Foram consultados os caminhos `api/health.js` e `api/health/index.js` na `main`; ambos retornaram 404 no GitHub (arquivos inexistentes).
- `vercel.json` contém rewrite genérico `/(.*) -> /`.
- Requisições GET a `/api/health` em produção e no preview responderam HTTP 200, mas o corpo foi o HTML da SPA, não JSON de health check.
- Logo, esse HTTP 200 é falso positivo de roteamento SPA. Não comprova inicialização das Functions, conectividade Supabase, disponibilidade da RPC ou integridade das APIs.
- A documentação anterior que dizia apenas “/api/health HTTP 200” deve ser interpretada como resposta da SPA e não como health check funcional. Ainda não foi criada rota nova nesta auditoria.

### CI da documentação

- PR #73 segue aberta, não draft, mergeable=true, base `main`.
- Head atual: `10db41260a5305374954725297aae63b88642f15`.
- Quality run #199 (`47457375502`) concluído com sucesso; job `quality` terminou `success`.
- Deployment Vercel de preview correspondente ao head atual está `READY`.

### Runtime Node

A divergência segue confirmada: `package.json` declara Node `22.x`; o projeto Vercel declara Node `24.x`. Não foi alterada a configuração. Definir uma versão única após validar dependências e CI.

### Escopo desta atualização

Foram feitas somente consultas de leitura ao GitHub e Vercel e alterações documentais na branch de auditoria. Nenhuma variável, secret, deployment de produção, rewrite, rota de API, dado Supabase ou pedido foi alterado.


## Atualização pós-merge e reconciliação documental — 04/12/2026 (BRT)

### GitHub
- PR #73 foi integrada à main. Merge commit: `58ccada38fa01996cd1dd94dba80c7dbcd23c51b`.
- Quality run #203 (`47460655983`) concluiu com sucesso: `npm ci`, `npm run check`, instalação do Chromium e `npm run test:e2e`.
- PR #66 permanece aberta em draft, `mergeable=false`, com base/head divergentes. Correções candidatas de seed/checkout não estão integradas.

### Vercel
- Deployment de produção: `dpl_Bk78CbjzRag7stjnmw4FUybChdNM`, `READY`, branch `main`, commit do merge #73; alias `turquia-marica.vercel.app`.
- Build log confirma clone do commit do merge, `npm run build` e deployment concluído.
- Vercel project setting Node 24.x é sobreposto por `engines.node=22.x` em `package.json`; build efetivo usa Node 22.x. Há warning de chunk size do Vite.
- Runtime logs de produção na janela de 50 minutos consultada não retornaram erros/fatais. Não generalizar esse resultado para períodos maiores.
- Variáveis principais presentes em Production, Preview e Development: `ADMIN_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. Google Maps/Places em Production e Preview. Valores não foram descriptografados. Comentários de `GOOGLE_MAPS_API_KEY` e `GOOGLE_MAPS_EMBED_KEY` indicam chaves de demonstração; validar antes do lançamento.
- Comentário da variável `ADMIN_TOKEN` registra rotação em 29/11/2026. Documentos que afirmam que permaneceu inalterado devem ser tratados como históricos/desatualizados. Valor não foi lido.

### Supabase
- Durante a inicialização, o estado transitou de `INACTIVE` para `COMING_UP`; uma consulta posterior retornou `ACTIVE_HEALTHY`, permitindo a auditoria read-only registrada adiante.
- `list_tables` falhou por banco inacessível. `get_issues` marcou segurança, performance e health como `unavailable` devido ao status `COMING_UP`.
- `list_migrations` retornou array vazio durante `COMING_UP`; isso não prova ausência de migrations. Histórico remoto e schema seguem não confirmados.
- Não foi possível confirmar tabelas, dados, preços, pedidos, grants, RLS, policies, RPCs, índices ou advisors.

### Revisão do código atual
- O risco de sobrescrita permanece em `supabase/migrations/20261128120000_align_products_menu_seed.sql` e `supabase/scripts/apply_remote_full.sql`, ambos com `price_cents = EXCLUDED.price_cents` no upsert.
- `src/hooks/useCatalog.js` usa fallback local provisório com `priceProvisional=true` e R$ 29,90 quando o catálogo remoto falha, expira ou não retorna produtos.
- `src/pages/CheckoutPage.jsx` não consome/verifica diretamente `provisional`; `canSubmit` considera `status === 'ready'`, itens e zona. O estado de fallback também pode estar `ready`, portanto falta bloqueio explícito por confirmação do catálogo/preço remoto.
- Não há `api/health.js` nem `api/health/index.js`. O rewrite genérico de `vercel.json` pode devolver a SPA em `/api/health`; não existe health check JSON validado.
- README e GUIA tinham descrições antigas de fallback, estado do banco e baseline. Foram reconciliados nesta atualização documental.

### Ações realizadas nesta atualização
- Leitura dos documentos Markdown do projeto, documentação operacional, AGENTS, contexto canônico, README, GUIA, ROADMAP, checklist, plano de implantação, decisões comerciais, operação admin, arquivos de API, hook de catálogo, checkout, migration de seed e script remoto.
- Atualização documental do contexto canônico, README, GUIA, próximos passos e auditoria para refletir o estado pós-merge e preservar os itens não verificados.
- Nenhuma alteração funcional, SQL, migration, seed, restauração, preço, pedido, segredo, variável Vercel ou configuração de produção.

### Limitações e próximo passo
Naquele momento a auditoria permanecia inconclusiva, pois o projeto ainda não estava `ACTIVE_HEALTHY`. A consulta posterior permitiu a auditoria completa abaixo. Não aplicar correções de banco nem liberar operação real sem resolver os findings. A próxima ação técnica prioritária é reconciliar o Supabase em leitura, atualizar PR #66 sobre a main atual e corrigir/testar o bloqueio do checkout e a preservação de preços antes de qualquer deploy funcional.


## Auditoria read-only completa do Supabase — 04/12/2026 (BRT)

O projeto voltou a `ACTIVE_HEALTHY` e permitiu revalidar o banco. A execução foi estritamente read-only: list_tables, list_migrations, get_issues, advisors e consultas SELECT em metadados/contagens. Nenhum dado foi escrito ou alterado.

### Estrutura e dados
- Supabase `turquia-lanches`, ref `sxpsewnfgpkppqivzvcc`, PostgreSQL 17.12, região `sa-east-1`, status `ACTIVE_HEALTHY`.
- Sete tabelas públicas: categories, products, product_option_groups, product_options, delivery_zones, orders e order_items. RLS habilitado em todas.
- Contagens sem dados pessoais: 5 categorias; 18 produtos ativos; 0 grupos de opcionais; 0 opções; 3 zonas ativas; 1 pedido com status pending; 1 item de pedido.
- Todos os 18 produtos estão com `price_cents=1412` (R$ 14,12). É valor fictício/de teste, não preço comercial oficial.

### Achado crítico: privilégios públicos incompatíveis com RLS
A consulta a `information_schema.role_table_grants` confirmou que os papéis `anon` e `authenticated` têm, em cada uma das sete tabelas públicas, SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER.

**TRUNCATE não é filtrado por RLS.** Portanto, os privilégios atuais permitem que papéis públicos truncem tabelas mesmo com RLS habilitado. Isso inclui tabelas de pedidos. É um bloqueio crítico de segurança. Não foi executado teste destrutivo.

Outros pontos confirmados:
- Default privileges no schema public concedem privilégios amplos a anon/authenticated para objetos criados por `postgres` e `supabase_admin`: tabelas com grants de escrita/TRUNCATE, sequences com rwU e funções com EXECUTE.
- A sequence `orders_order_number_seq` concede USAGE, SELECT e UPDATE a anon/authenticated.
- Policies existentes são apenas SELECT em categories, products, product_option_groups, product_options e delivery_zones. As quatro primeiras usam `USING (true)`; zonas usam `active=true`. As policies não filtram status de categorias/produtos/opções.
- `orders` e `order_items` têm RLS habilitado, mas nenhuma policy. A ausência de policy bloqueia acesso por linha, mas não neutraliza TRUNCATE.
- `create_order(jsonb)` é SECURITY DEFINER, owner `postgres`, `search_path=public`; EXECUTE negado a anon/authenticated e permitido a service_role. O privilégio da RPC está restrito corretamente no snapshot consultado.
- `handle_updated_at()` tem `proconfig=null` (search_path mutável) e EXECUTE concedido a anon/authenticated. Advisor de segurança confirma Function Search Path Mutable.

### Drift do histórico de migrations
Histórico remoto:
1. `20261121205545 init_schema`
2. `20261121211412 delivery_zones_and_triggers`
3. `20261122220703 create_order_rpc`
4. `20261122220715 fix_handle_updated_at_search_path`
5. `20261128055419 create_order_grants`

Arquivos locais em main:
1. `20261121205545_init_schema.sql`
2. `20261121211412_delivery_zones_and_triggers.sql`
3. `20261122214600_create_order_rpc.sql`
4. `20261123024500_create_order_grants.sql`
5. `20261128120000_align_products_menu_seed.sql`

Há timestamps divergentes em create_order_rpc e create_order_grants; migration de fix search_path consta no remoto, mas não no repositório; migration local de alinhamento de seed não consta no histórico remoto. Além disso, a função remota handle_updated_at continua sem search_path fixo, apesar da migration remota de fix registrada. Não executar `db push`, `migration repair`, seed ou script remoto até comparar conteúdo, efeitos e histórico.

### Advisors
- Segurança: 1 warning para search_path mutável em handle_updated_at; 2 info para RLS sem policy em orders e order_items.
- Performance: 2 FKs sem índice de cobertura (product_option_groups.product_id e product_options.group_id); 6 índices aparecem como unused. Em banco com pouco tráfego, não remover índices apenas por esse indicador.
- Checks de segurança, performance e health concluídos, com os findings acima.

### Relação com PR #66
A PR #66 contém proposta de hardening que revoga grants públicos, recria policies por status, revoga privilégios de sequences e corrige search_path. Contudo, permanece aberta em draft, com divergência de base e `mergeable=false`. A migration proposta trata default privileges para postgres, mas o snapshot remoto também apresenta ACLs amplas para supabase_admin; revisar esse papel antes de considerar a proposta suficiente. Não aplicar a migration diretamente sem atualizar/reconciliar e validar em staging.

### Plano corretivo prioritário
1. Remover grants públicos excessivos nas sete tabelas, sobretudo TRUNCATE; preservar somente SELECT necessário no catálogo e zonas.
2. Corrigir default privileges para todos os roles efetivamente usados para criar objetos, incluindo postgres e supabase_admin após confirmação de ownership/uso.
3. Revogar privilégios públicos da sequence e EXECUTE desnecessário de funções.
4. Ajustar policies para filtrar categorias/produtos/opções ativos; manter pedidos sem acesso direto de clientes.
5. Fixar search_path de handle_updated_at e verificar função/triggers.
6. Reconciliar migration history local/remoto antes de qualquer migration/repair.
7. Corrigir seed para preservar preço existente e bloquear checkout se catálogo for provisório.
8. Testar em staging, inclusive tentativa de TRUNCATE como anon/authenticated, antes de qualquer mudança de produção.

Nenhum GRANT/REVOKE, DDL, migration, seed, alteração de preço, pedido, segredo ou variável Vercel foi executado. O único pedido existente foi contado sem acessar dados pessoais.


### Confirmação adicional de privilégios efetivos — 04/12/2026 (BRT)
- `has_schema_privilege`: anon e authenticated têm USAGE em public, sem CREATE.
- `has_table_privilege` confirmou TRUNCATE=true para anon e authenticated em cada uma das sete tabelas. Não foi feita tentativa de TRUNCATE.
- As sete tabelas atuais são de propriedade de postgres. Default ACLs consultadas também mostram privilégios amplos para objetos criados por postgres e supabase_admin; a migration candidata da PR #66 revoga defaults de postgres, mas não trata supabase_admin.
- `orders_order_number_seq` concede USAGE, SELECT e UPDATE a anon/authenticated.
- Categorias: 4 active e 1 construction. Products: 18 ativos, 9 com image_url e 9 sem image_url; o frontend usa imagens locais como fallback.
- O script `supabase/scripts/apply_remote_full.sql` redefine `public.handle_updated_at()` sem fixar search_path. Se executado depois de uma correção, pode reintroduzir o finding. Não executar o script atual.
