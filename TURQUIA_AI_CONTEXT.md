# TURQUIA_AI_CONTEXT.md — Contexto canônico para agentes de IA

> **Leitura obrigatória antes de qualquer trabalho neste repositório.**
 > Última consolidação: 05/12/2026 (BRT, revalidação GROK-00/GROK-01).
> Este documento é um índice operacional e um checkpoint de contexto, não substitui a inspeção do código, dos serviços ou dos documentos especializados.

## 1. Objetivo do produto

Turquia Lanches é um site institucional e catálogo digital da loja em Parque Nanci, Maricá/RJ. O objetivo de produto é evoluir para uma plataforma própria de catálogo, preços e pedidos:

- Portfólio institucional completo.
- Catálogo ativo administrado e persistido no Supabase.
- Preços oficiais e opcionais controlados no banco.
- Sacola e checkout.
- Persistência de cada pedido no Supabase.
- Recalcular preço, taxa e total no servidor/banco. O navegador nunca é autoridade financeira.
- Depois de persistir o pedido, oferecer abertura do WhatsApp com resumo estruturado.
- WhatsApp é canal de comunicação, não banco de dados nem prova de recebimento.
- Não afirmar pagamento, aceitação da loja ou conclusão de pedido sem evidência real.

Produção pública: https://turquia-marica.vercel.app/

## 2. Regra de leitura obrigatória

Todo agente, modelo ou ferramenta de IA deve seguir esta sequência antes de alterar qualquer coisa:

1. Ler `AGENTS.md` integralmente.
2. Ler este `TURQUIA_AI_CONTEXT.md`.
3. Ler `GUIA.md` para estado documentado do código/infraestrutura e conferir se suas afirmações ainda correspondem ao código e aos serviços.
4. Ler `ROADMAP.md` para identificar fase, escopo e autorização atual.
5. Ler `documentacao/PROXIMOS-PASSOS.md` e a auditoria mais recente em `documentacao/AUDITORIA-AAAA-MM-DD.md`.
6. Ler documentos especializados pertinentes à tarefa, como plano de implantação, decisões pendentes, operação admin e checklist de lançamento.
7. Inspecionar arquivos, scripts, testes, configuração, Git e serviços envolvidos. Não executar uma ação com base apenas em documentação.

Se não conseguir ler um documento, declarar isso. Não fingir que o leu.

## 3. Hierarquia e precedência das fontes

Quando houver divergência, aplicar esta ordem:

1. **Instrução explícita e recente do usuário**, dentro dos limites de segurança e autorização.
2. **Estado observado diretamente** no código, GitHub, Vercel, Supabase e testes, com data e evidência.
3. **Este contexto e a auditoria operacional mais recente**, para orientar a investigação e expor bloqueios conhecidos.
4. **AGENTS.md**, para regras globais de trabalho e segurança.
5. **GUIA.md**, para estado documentado do projeto.
6. **ROADMAP.md**, para escopo futuro aprovado e critérios de aceite.
7. **Documentos de planejamento e operação** específicos.
8. **Histórico, conversas, commits antigos e suposições**: apenas contexto histórico, nunca prova do estado atual.

O código não prova que um serviço remoto está operacional. Um documento não prova que o código ainda corresponde ao documento. Sempre reconciliar.

## 4. Estado técnico conhecido na auditoria de 04/12/2026

Este é um checkpoint histórico recente. Antes de tomar decisões, revalidar os itens que podem ter mudado.

### GitHub

- Repositório: `lnpott/Turquia-Marica`.
- Branch de produção: `main`.
- Baseline auditado: commit `b8704cb54c6e927d696db00cd2868cd29293a306`, após PR #72.
- PR #73 foi integrada à main. Merge commit: `58ccada38fa01996cd1dd94dba80c7dbcd23c51b`. Quality #203 passou.
- PR #66 está aberta em draft, divergente da main (10 commits ahead / 22 behind no momento da auditoria). `npm run check` passou naquele estado, mas E2E apresentou duas falhas de contagem de preço: esperava 9 ocorrências de `R$ 29,90`, encontrou 10; 42 testes passaram e 2 falharam.
- PRs #69 e #71 foram fechadas sem merge. Não tratar suas alterações como integradas.
- PR #72 foi integrada.
- Revalidar status, base/head, checks e diffs antes de atualizar ou integrar qualquer PR.

### Supabase

- Projeto: `turquia-lanches`, ref `sxpsewnfgpkppqivzvcc`.
- Estado reportado inicialmente: **INACTIVE**. Na reconsulta após o merge, o estado mudou para **COMING_UP**, ainda diferente de `ACTIVE_HEALTHY`.
- Consultas read-only de tabelas falharam; checks de segurança, performance e health estão indisponíveis. A listagem de migrations retornou array vazio durante `COMING_UP`, resultado que não certifica histórico vazio.
- Não foi possível confirmar estado remoto atual de schema, catálogo, preços, pedidos, RLS, policies, grants, RPCs, índices ou histórico de migrations.
- Inventários anteriores, inclusive os de 29/11, são históricos e não certificam o estado atual.
- Não restaurar/reativar, executar SQL, migration, seed, `db push`, `migration repair`, alterar dados ou criar pedidos reais sem autorização explícita e reconciliação prévia do estado remoto.
- Confirmar se a inatividade é intencional antes de qualquer tentativa de recuperação.

### Integridade de preços e checkout

- Risco identificado na migration `supabase/migrations/20261128120000_align_products_menu_seed.sql` e no script `supabase/scripts/apply_remote_full.sql`: upsert com `price_cents = EXCLUDED.price_cents` pode sobrescrever preços já existentes.
- PR #66 contém correção candidata nos dois caminhos, ainda não integrada no checkpoint auditado.
- O checkout em `main` não verifica diretamente `remoteConfirmed`; PR #66 propõe bloquear checkout enquanto catálogo remoto não estiver confirmado.
- Não assumir que a correção candidata está validada ou integrada. Reinspecionar arquivos e testes na branch atual.
- Não aplicar seed nem alterar preços comerciais sem autorização e validação do banco.

### Vercel

- Projeto: `turquia-marica`, ID `prj_7POeJLsuXiscd9oFqOGwLsQnjogZ`, team `lnpotts-projects`.
- Produção pós-merge: deployment `dpl_Bk78CbjzRag7stjnmw4FUybChdNM`, branch `main`, commit `58ccada38fa01996cd1dd94dba80c7dbcd23c51b`, estado `READY`.
- Homepage de produção e previews consultados responderam HTTP 200. Isso não certifica catálogo, admin, pedidos ou dependências.
- **Falso positivo de health check:** `/api/health` respondeu HTTP 200 com HTML da SPA. Não existia handler `api/health.js` nem `api/health/index.js` na main auditada; o rewrite genérico de `vercel.json` capturava a rota. Portanto, health check JSON real não estava implementado/validado.
- Erros agregados de runtime na Vercel: nenhum encontrado na janela de sete dias consultada.
- Variáveis principais estavam cadastradas em Production, Preview e Development: `ADMIN_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`. A presença foi verificada sem descriptografar valores. Variáveis Google Maps/Places também foram vistas em Production e Preview.
- Não ler, imprimir, copiar ou documentar valores secretos.
- Divergência de runtime: Vercel informava Node 24.x e `package.json` declarava 22.x. Alinhar somente após validar dependências e CI.

## 5. Bloqueios e prioridades técnicas

Ordem recomendada, sujeita a revalidação e autorização:

1. Confirmar com o responsável se o Supabase INACTIVE é intencional. Não tentar restaurar por conta própria.
2. Quando autorizado e acessível, executar auditoria read-only completa e reconciliar migrations remotas antes de qualquer escrita.
3. Corrigir e testar o seed para preservar preço existente em conflito, em todos os caminhos de aplicação.
4. Atualizar/reconciliar PR #66 com a main atual, resolver divergência e corrigir as falhas E2E sem enfraquecer os testes.
5. Garantir que checkout seja bloqueado se catálogo/preço remoto não estiver confirmado.
6. Implementar health check JSON real e teste que valide status, content-type e body, impedindo rewrite para HTML da SPA. Separar liveness de readiness; readiness só deve verificar dependências realmente consultadas.
7. Alinhar versão Node entre Vercel, `package.json` e CI, após teste de compatibilidade.
8. Atualizar GUIA/README/roadmap e reconciliar históricos contraditórios de `ADMIN_TOKEN`.
9. Validar admin, preços, idempotência, pedidos e operação WhatsApp em ambiente controlado antes de lançamento.
10. Só liberar operação real após critérios de lançamento e confirmação humana dos dados comerciais.

Não executar a sequência automaticamente. Cada item depende do escopo autorizado, da disponibilidade dos serviços e dos critérios de aceite.

## 6. Segurança e limites de autorização

Sem autorização específica, o agente pode inspecionar, pesquisar, propor e preparar documentação. Não pode presumir autorização para:

- restaurar ou reativar Supabase;
- aplicar migrations, SQL, seeds ou alterar dados;
- modificar preços, catálogo comercial ou pedidos reais;
- alterar, rotacionar ou revelar segredos e tokens;
- mudar configuração de produção ou variáveis da Vercel;
- promover deployment ou publicar alteração funcional em produção;
- executar operações destrutivas, reset, force push ou merge;
- inventar dados comerciais, telefones, horários, endereços, preços ou políticas de entrega.

Autorização para documentar/commitar/push de documentação não equivale a autorização para executar operações funcionais ou remotas de alto impacto.

## 7. Padrão de trabalho para qualquer IA

- Começar por inspeção; não presumir que este checkpoint continua atual.
- Distinguir claramente: **confirmado**, **inferido**, **não verificado**, **histórico** e **bloqueado**.
- Informar data, branch, commit e ambiente quando registrar evidência.
- Preferir documentação oficial para fatos externos e registrar a versão/data consultada.
- Fazer mudanças mínimas e rastreáveis, sem refatoração oportunista.
- Não desabilitar testes, lint, TypeScript, RLS ou validações para obter resultado verde.
- Nunca declarar sucesso com base apenas em HTTP 200, build verde ou código aparentemente correto.
- Não afirmar que executou comandos, testes, deploys, commits ou operações sem evidência.
- Não repetir investigação já comprovada sem motivo; usar checkpoints existentes e atualizar apenas o que mudou.
- Ao concluir uma tarefa, registrar arquivos, decisões, testes executados e não executados, riscos, pendências, branch, commit, push e PR.
- Parar ao concluir o escopo solicitado. Não iniciar a próxima fase automaticamente.

## 8. Documentos de referência

| Documento | Papel |
|---|---|
| `AGENTS.md` | Regras globais e segurança para agentes |
| `TURQUIA_AI_CONTEXT.md` | Este checkpoint canônico de contexto e handoff |
| `GUIA.md` | Estado documentado do código e infraestrutura |
| `ROADMAP.md` | Fases, escopo aprovado e critérios de aceite |
| `documentacao/PROXIMOS-PASSOS.md` | Sequência operacional e pendências |
| `documentacao/AUDITORIA-2026-12-04.md` | Evidências da auditoria técnica de 04/12/2026 |
| `documentacao/PLANO-IMPLANTACAO-CATALOGO-PEDIDOS.md` | Arquitetura funcional e técnica do produto |
| `documentacao/DECISOES-PENDENTES.md` | Decisões comerciais/operacionais humanas |

## 9. Instrução para agentes seguintes

Antes de responder que conhece o projeto ou começar uma implementação, confirme que leu `AGENTS.md` e este arquivo. Depois valide o estado atual diretamente. Se uma informação estiver desatualizada, corrija o documento correspondente com evidência e data, preservando o histórico quando necessário.

**Regra central: contexto persistente orienta a investigação; evidência atual determina a decisão.**


## 10. Estado intermediário pós-merge antes de ACTIVE_HEALTHY — 04/12/2026 (BRT)

Este bloco substitui qualquer estado anterior que conflite com a verificação pós-merge.

### Estado confirmado
- PR #73 integrada. Merge commit da main: `58ccada38fa01996cd1dd94dba80c7dbcd23c51b`.
- Quality run #203 (`47460655983`) passou: `npm ci`, `npm run check`, instalação do Chromium e `npm run test:e2e` concluídos com sucesso.
- Vercel produção: deployment `dpl_Bk78CbjzRag7stjnmw4FUybChdNM`, `READY`, alias `turquia-marica.vercel.app`. Build concluiu e foi associado ao merge commit.
- Vercel project setting é Node 24.x, mas o build log confirma que `package.json` com `engines.node=22.x` prevalece; versão efetiva do build: Node 22.x. Há warning de chunk size no build.
- Nenhum erro/fatal apareceu nos runtime logs da Vercel na janela de 50 minutos consultada.
- Variáveis principais verificadas sem descriptografar valores: `ADMIN_TOKEN`, `SUPABASE_SERVICE_ROLE_KEY`, `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` em Production, Preview e Development. Google Maps/Places presentes em Production e Preview; comentários de duas chaves identificam valores como demonstração.

### Estado remoto Supabase
- Projeto `turquia-lanches`, PostgreSQL 17.12, ref `sxpsewnfgpkppqivzvcc`.
- Status atual observado: `COMING_UP`, não `ACTIVE_HEALTHY`.
- `list_tables` falhou; checks de segurança/performance/health indisponíveis. `list_migrations=[]` enquanto o projeto estava `COMING_UP` não é prova de que o histórico remoto esteja vazio.
- Schema, catálogo, preços, pedidos, grants, RLS, policies, RPC, índices e histórico remoto continuam sem confirmação.

### Código e bloqueios ainda presentes na main
- Seed risk persiste em `supabase/migrations/20261128120000_align_products_menu_seed.sql` e `supabase/scripts/apply_remote_full.sql`: `price_cents = EXCLUDED.price_cents` pode sobrescrever preços existentes.
- `src/hooks/useCatalog.js` usa catálogo local provisório a R$ 29,90 quando o catálogo remoto falha, expira ou não retorna produtos.
- `src/pages/CheckoutPage.jsx` não verifica diretamente `provisional`; usa `status === 'ready'` e validação de itens/zona. Não liberar checkout com preço provisório.
- A PR #66 continua aberta em draft, `mergeable=false`; suas correções propostas não estão integradas.
- Não há handler `api/health.js` nem `api/health/index.js`; rewrite genérico da SPA pode devolver HTML em `/api/health`. Não há health check JSON funcional validado.

### Próxima sequência segura
1. O projeto voltou a `ACTIVE_HEALTHY`; auditoria read-only realizada e registrada nas seções 11 e 12.
2. Reconciliar os findings de segurança e migration drift antes de qualquer escrita. Não usar `list_migrations=[]` durante `COMING_UP` como baseline.
3. Atualizar/reconciliar PR #66 com a main atual, rever a correção de seed e o bloqueio de checkout, corrigir E2E e testar em staging.
4. Implementar health check JSON real e teste de content-type/body para impedir rewrite SPA.
5. Alinhar configuração Node 24.x do projeto Vercel com Node 22.x efetivo ou alterar ambos de forma deliberada e validada.
6. Confirmar que as chaves Google Maps/Places são de produção, com restrições e billing adequados.

Nenhuma restauração, SQL, migration, seed, alteração de preço/pedido, alteração de segredo ou variável Vercel foi executada nesta verificação.


## 11. Auditoria read-only do Supabase após ACTIVE_HEALTHY — 04/12/2026 (BRT)

### Dados e estrutura confirmados
- Supabase `turquia-lanches`, PostgreSQL 17.12, `ACTIVE_HEALTHY`.
- Sete tabelas públicas, todas com RLS habilitado: categories, products, product_option_groups, product_options, delivery_zones, orders e order_items.
- Contagens: 5 categorias; 18 produtos ativos; 0 grupos de opcionais; 0 opções; 3 zonas ativas; 1 pedido pendente e 1 item de pedido. Não foram consultados campos pessoais do pedido.
- Os 18 produtos têm `price_cents=1412` (R$ 14,12), valor de teste, não preço comercial.

### Segurança: prioridade crítica
- `anon` e `authenticated` têm SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER nas sete tabelas públicas.
- `TRUNCATE` não é limitado por RLS. O grant público permite truncar tabelas mesmo com RLS habilitado. Tratar como bloqueio crítico de segurança e remover via migration revisada, não por tentativa manual.
- Default privileges para objetos criados por `postgres` e `supabase_admin` também concedem grants amplos a anon/authenticated. A sequence `orders_order_number_seq` concede USAGE/SELECT/UPDATE aos papéis públicos.
- Policies: cinco SELECT; categorias, produtos, grupos e opções usam predicado `true`; zonas filtram `active=true`. orders/order_items não têm policies.
- `create_order(jsonb)`: SECURITY DEFINER, owner postgres, search_path=public, EXECUTE negado a anon/authenticated e permitido a service_role.
- `handle_updated_at()`: `proconfig=null`, search_path mutável, EXECUTE permitido a anon/authenticated; advisor sinaliza warning.

### Migrations e advisors
- Remoto: `20261121205545 init_schema`, `20261121211412 delivery_zones_and_triggers`, `20261122220703 create_order_rpc`, `20261122220715 fix_handle_updated_at_search_path`, `20261128055419 create_order_grants`.
- Local: `20261121205545_init_schema.sql`, `20261121211412_delivery_zones_and_triggers.sql`, `20261122214600_create_order_rpc.sql`, `20261123024500_create_order_grants.sql`, `20261128120000_align_products_menu_seed.sql`.
- Histórico remoto/local diverge: timestamps diferentes em create_order_rpc e grants; fix de search_path remoto não existe localmente; align_products_menu_seed local não aparece no remoto.
- Advisors: 1 warning de search_path mutável; 2 info de RLS sem policy em orders/order_items; 2 FKs sem índice de cobertura; 6 índices sem uso observado.
- O script remoto e a migration local de seed continuam com `price_cents = EXCLUDED.price_cents`; podem sobrescrever preços.
- PR #66 contém uma proposta de hardening, mas está aberta em draft e `mergeable=false`. Ela revoga grants e corrige policies, porém precisa ser atualizada e revisada; o tratamento de default privileges nela cobre postgres e precisa considerar também supabase_admin conforme ACLs remotas.

### Restrições e ordem segura
1. Não liberar operação pública enquanto grants TRUNCATE e default privileges não forem corrigidos e verificados.
2. Atualizar/reconciliar PR #66 e o histórico de migrations antes de qualquer DDL.
3. Corrigir search_path e EXECUTE da trigger function.
4. Corrigir seed e checkout provisório.
5. Testar em staging antes de aplicar hardening em produção.

Somente SELECTs e inspeções read-only foram executados. Nenhum GRANT/REVOKE, DDL, migration, seed, preço, pedido ou dado foi alterado.


## 12. Confirmação adicional de segurança do banco — 04/12/2026 (BRT)

- `has_schema_privilege`: anon/authenticated têm USAGE em public e não têm CREATE.
- `has_table_privilege` confirmou TRUNCATE efetivo para anon e authenticated nas sete tabelas públicas. Não foi feito teste destrutivo. RLS não filtra TRUNCATE.
- Todas as sete tabelas atuais pertencem a postgres. Default ACLs amplas também existem para objetos criados por postgres e supabase_admin; a migration candidata da PR #66 só revoga defaults de postgres, então revisar o papel supabase_admin se ele criar objetos.
- A sequence `orders_order_number_seq` concede USAGE/SELECT/UPDATE a anon/authenticated.
- 4 categorias active e 1 construction; 18 produtos ativos, 9 com image_url e 9 sem. O frontend preenche imagens faltantes com assets locais.
- `supabase/scripts/apply_remote_full.sql` redefine `handle_updated_at()` sem fixar search_path e pode reintroduzir o finding após correção. Não executar o script atual.

**Bloqueio:** não liberar operação pública até remover grants TRUNCATE e defaults indevidos, validar policies e reexecutar auditoria de privilégios.


## 13. Plano GROK — implementação integral

- Plano operacional criado em `documentacao/PLANO_GROK_IMPLEMENTACAO.md` (05/12/2026).
- GROK organiza a implementação em dez checkpoints: baseline, hardening Supabase, reconciliação de migrations, governança de preços, catálogo/checkout, integridade de pedidos, health/runtime/integrações, integridade/índices/opcionais, QA integrado e pré-lançamento.
- O plano não significa que os lotes funcionais foram implementados. Status atual: GROK-00 e GROK-01 concluídos em 05/12/2026, somente em leitura; GROK-02 bloqueado por staging, revisão e autorização; demais lotes não iniciados.
- A auditoria de 04/12 foi revalidada em 05/12. O relatório atual é `documentacao/AUDITORIA-2026-12-05.md`; não repetir GROK-00/01 sem motivo ou mudança de estado.
- `ROADMAP.md` continua sendo a fonte de escopo e critérios de aceite; `AGENTS.md`, `GUIA.md` e `documentacao/AUDITORIA-2026-12-05.md` permanecem leituras obrigatórias.
- Não liberar operação pública enquanto o hardening de privilégios, especialmente TRUNCATE e default ACLs, não estiver aplicado e comprovado em ambiente de validação.
- O plano não autoriza alterar preços, pedidos, secrets, variáveis Vercel ou executar SQL destrutivo.


## Revalidação GROK-00/GROK-01 — 05/12/2026 (BRT)

A auditoria read-only atualizada está em [documentacao/AUDITORIA-2026-12-05.md](documentacao/AUDITORIA-2026-12-05.md).

- Supabase voltou a ser confirmado como ACTIVE_HEALTHY, PostgreSQL 17.12 em sa-east-1.
- Estrutura: sete tabelas públicas com RLS; contagens: 5 categorias, 18 produtos, 0 grupos/opções, 3 zonas, 1 pedido e 1 item. Nenhum dado pessoal do pedido foi consultado.
- Todos os 18 produtos estão ativos e com price_cents=1412 (R$ 14,12), valor de teste, não comercial.
- Policies: cinco policies permissivas de SELECT para public; quatro com USING(true), uma de zonas com active=true. Nenhuma policy em orders/order_items.
- anon e authenticated mantêm SELECT/INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER efetivos nas sete tabelas. RLS não bloqueia TRUNCATE.
- Sequence orders_order_number_seq mantém USAGE/SELECT/UPDATE para anon/authenticated.
- Default ACLs amplas persistem para objetos criados por postgres e supabase_admin.
- create_order(jsonb) segue SECURITY DEFINER, search_path=public, EXECUTE apenas para service_role entre os papéis consultados.
- handle_updated_at() continua com proconfig NULL e EXECUTE público; três triggers a chamam. O advisor de segurança continua apontando search_path mutável.
- Histórico remoto: init_schema, delivery_zones_and_triggers, create_order_rpc (timestamp remoto diferente do local), fix_handle_updated_at_search_path e create_order_grants (timestamp remoto diferente do local). A migration local align_products_menu_seed não consta no histórico remoto.
- Advisors também apontam duas FKs sem índice de cobertura e seis índices unused; não remover índices só por esse sinal.
- GitHub main auditada em 026040bf6966d9268755c150a6454bbc2499b6d3, PRs #79 e #80 merged, nenhuma PR aberta. Vercel production READY no mesmo commit; check Vercel success.

### Resultado dos lotes
- GROK-00: concluído.
- GROK-01: concluído no escopo read-only. Diff textual integral das migrations remotas não foi possível porque o conector retorna histórico e schema efetivo, não os arquivos SQL remotos.
- GROK-02: bloqueado até staging isolado, revisão da migration e autorização explícita.

Nenhuma escrita foi feita no banco. A migration 20261205120000_harden_public_privileges.sql continua não aplicada e não autorizada para produção.


## Checkpoint Supabase GROK-03 — 05/12/2026 (BRT)

**Decisão vigente:** prioridade funcional com custo adicional zero. Não criar branches Supabase pagas, projetos ou serviços faturáveis. GROK-02 (hardening global) está adiado. A decisão não elimina os findings de segurança conhecidos.

Projeto Supabase existente: `turquia-lanches`, ref `sxpsewnfgpkppqivzvcc`, PostgreSQL 17.12, `ACTIVE_HEALTHY`.

Migration aplicada no projeto:
- versão `20261205203942`
- nome `grok_03_order_option_snapshots`
- arquivo `supabase/migrations/20261205203942_grok_03_order_option_snapshots.sql`
- branch GitHub `feat/grok-03-supabase-order-options`
- PR draft #85: https://github.com/lnpott/Turquia-Marica/pull/85
- ainda sem merge para main.

O que foi preparado:
- Nova tabela `public.order_item_options` para snapshots de nome/preço/quantidade/total dos opcionais em cada item de pedido.
- Índices para snapshots e FK de grupos/opções.
- Constraint de limites válidos em `product_option_groups`.
- RLS na nova tabela, sem SELECT para anon/authenticated e SELECT concedido a service_role.
- RPC `create_order(jsonb)` agora valida quantidade inteira, IDs duplicados, disponibilidade/associação dos opcionais e limites min/max; recalcula preços e grava snapshots normalizados.
- Campo legado `order_items.selected_options` continua armazenando IDs para compatibilidade.

Testes transacionais sintéticos executados e revertidos: snapshot de adicional persistido dentro da transação, cálculo correto de subtotal/taxa/total e rejeição de grupo obrigatório sem seleção. Após rollback, banco manteve 5 categorias, 18 produtos, 0 grupos/opções, 3 zonas, 1 pedido, 1 item e 0 snapshots temporários. A sequence de pedidos avançou durante os testes com rollback; gaps de sequence são normais e nenhum pedido de teste foi persistido.

Pendências imediatas de aplicação:
- Atualizar `api/orders.js` para mapear erros `OPTION_SELECTION_LIMIT`, `DUPLICATE_OPTIONS`, `INVALID_ORDER_ITEM`, `INVALID_ORDER_PAYLOAD` como erros de negócio, não 500 genérico.
- Atualizar `api/admin.js` para consultar `order_item_options` junto dos itens e exibir snapshots no painel.
- Ajustar confirmação/WhatsApp para mostrar os nomes e preços dos opcionais.
- Ainda não há opcionais comerciais cadastrados. Não inventar dados.
- Os 18 preços de R$ 14,12 continuam sendo valores de teste, não preços oficiais.
- Checkout seleciona manualmente uma zona; `delivery_radius_km` continua guardando o limite máximo da zona, não distância geográfica calculada.
- A função continua SECURITY DEFINER com `search_path=public`; finding conhecido, GROK-02 adiado.
- Divergência do histórico de migrations anteriores permanece pendente de reconciliação.

Plano canônico: `documentacao/PLANO_GROK_IMPLEMENTACAO.md`, seção 11–12. Não fazer merge sem revisão. Não aplicar seeds nem alterar preços/pedidos reais.


---

## Consolidação pós-merge GROK-03 — 05/12/2026

- PR #85 foi merged em `main` (squash commit `c5d4176e84a3175c1a20b7a15042f99731f9fdea`). A migration `20261205203942_grok_03_order_option_snapshots` já estava aplicada no Supabase principal; o merge sincronizou a migration versionada no repositório.
- Projeto Supabase `turquia-lanches` permanece `ACTIVE_HEALTHY`, região `sa-east-1`; histórico remoto contém a migration GROK-03.
- Notebook Supabase com auditoria e verificações read-only: https://supabase.com/dashboard/project/sxpsewnfgpkppqivzvcc/explorer/notebook/01def04a-0eae-4495-8775-803de1cf979c
- PR #84 permanece adiado e não merged; hardening global não aplicado.
- GROK-03: banco preparado e migration versionada; integração da aplicação (API, painel, confirmação e WhatsApp) ainda pendente.
- Não alterar dados comerciais, pedidos históricos ou preços de teste; não criar recursos pagos.
- Consulte `documentacao/CONSOLIDACAO_PRS_GROK_2026-12-05.md` para a auditoria detalhada e sequência operacional.
