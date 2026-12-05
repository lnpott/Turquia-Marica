# PLANO GROK — Implementação integral e preparação para lançamento

**Identificador:** GROK  
**Projeto:** Turquia Lanches  
**Status:** GROK-00/GROK-01 concluídos em 05/12/2026 no escopo read-only; GROK-02 bloqueado por staging/autorização  
**Data de elaboração:** 05/12/2026  
**Branch de registro anterior:** `docs/GROK-plan-supabase-revalidation`; revalidação atual em `audit/grok-01-readonly-revalidation-2026-12-05`

> GROK é o nome deste plano de execução. Não representa uma mudança de modelo, fornecedor ou arquitetura. Este documento organiza a implementação integral do escopo já aprovado no `ROADMAP.md`, usando os findings confirmados nas auditorias Supabase de 04/12 e 05/12/2026.

---

## 1. Objetivo

Levar o Turquia Lanches de seu estado atual para uma operação comercial tecnicamente segura e verificável, garantindo:

1. Banco Supabase protegido contra operações públicas indevidas.
2. Histórico de migrations reconciliado sem perda de dados.
3. Preços controlados exclusivamente pelo painel administrativo autorizado.
4. Catálogo público consistente e sem preço fictício apresentado como comercial.
5. Checkout bloqueado quando preço/disponibilidade não forem confirmados.
6. Pedidos calculados e persistidos no servidor, de forma atômica e idempotente.
7. Pedidos e snapshots históricos privados e imutáveis.
8. Health check real, observabilidade mínima e configuração de produção coerente.
9. Testes automatizados, E2E e validação visual antes do lançamento.

**Regra central:** Supabase é a fonte persistente oficial de catálogo, preço, disponibilidade, zonas e pedidos. O navegador nunca é autoridade para preço ou total.

## 2. Fontes de verdade e precedência

Antes de cada lote, o agente deve ler:
- `AGENTS.md`: regras obrigatórias para agentes.
- `GUIA.md`: arquitetura e estado técnico verificado.
- `ROADMAP.md`: escopo, lotes e critérios de aceite aprovados.
- `documentacao/AUDITORIA-2026-12-04.md`: evidências e findings de segurança.
- Este documento: sequência de execução e checkpoints GROK.

Em caso de divergência:
1. O estado observado no código, GitHub, Vercel e Supabase prevalece sobre descrições antigas.
2. `ROADMAP.md` define escopo e critérios funcionais aprovados.
3. `GUIA.md` registra arquitetura e estado técnico atual.
4. A auditoria registra evidências do snapshot de 04/12/2026; findings devem ser revalidados antes de qualquer alteração.
5. Este plano organiza a execução, mas não substitui aprovação de mudanças nem autoriza operação destrutiva.

Não assumir que o estado atual do banco permaneceu igual desde a auditoria. Revalidar grants, ownership, default ACLs, policies, migrations e advisors em modo read-only imediatamente antes de preparar migrations.

## 3. Situação inicial conhecida

### 3.1 Findings da auditoria de 04/12/2026

Findings confirmados na auditoria de 04/12/2026:
- Sete tabelas públicas com RLS habilitado.
- `anon` e `authenticated` tinham privilégios excessivos, incluindo `TRUNCATE`, nas sete tabelas. RLS não protege contra `TRUNCATE`.
- Default privileges amplos associados a objetos criados por `postgres` e `supabase_admin`.
- A sequence `orders_order_number_seq` concedia privilégios a papéis públicos.
- Policies de leitura de categorias/produtos/opções não filtravam status ativo; `orders` e `order_items` não tinham policies.
- `handle_updated_at()` tinha `search_path` mutável e EXECUTE público.
- Histórico de migrations remoto/local divergente.
- Seed continha `price_cents = EXCLUDED.price_cents`, com risco de sobrescrever preço administrado.
- Fallback local do catálogo podia expor preço provisório; checkout não verificava explicitamente o marcador `provisional`.
- `/api/health` não tinha handler JSON comprovado e podia cair no rewrite da SPA.
- Configuração Vercel/Node apresentava divergência entre setting 24.x e `engines.node=22.x`; build anterior usou Node 22.x.
- Chaves Google Maps/Places tinham comentários indicando valores de demonstração, exigindo validação.

Dados comerciais vistos no snapshot: preços de R$ 14,12 eram fictícios/de teste. Não são preços oficiais e não devem ser publicados como comerciais.

## 4. Regras inegociáveis

- Não executar `TRUNCATE`, `DROP`, `DELETE` em massa, reset de banco ou operação destrutiva para “testar” segurança.
- Não executar `supabase db push`, `migration repair`, seed ou `apply_remote_full.sql` antes de reconciliação formal e revisão.
- Não sobrescrever preços existentes com seed, migration ou deploy.
- Não inventar preços, produtos, disponibilidade, taxas, endereço, telefone, WhatsApp ou regras comerciais.
- Não expor `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_TOKEN` ou qualquer segredo no frontend, logs, commits ou artefatos.
- Não permitir acesso público direto a pedidos e itens de outros clientes.
- Não confiar em preço, subtotal, taxa ou total enviados pelo navegador.
- Não criar pedido real durante teste sem autorização operacional explícita.
- Não alterar `ADMIN_TOKEN` nem segredos/variáveis Vercel sem autorização específica.
- Cada lote deve ser uma PR pequena, com testes, evidências e revisão independente.
- Não fazer merge automático só porque CI está verde; validar o diff e os critérios de aceite.

## 5. Plano de execução por lotes

### GROK-00 — Reconhecimento e baseline (pré-requisito)

**Objetivo:** confirmar o estado real antes de tocar no sistema.

Tarefas:
1. Ler as fontes de verdade listadas na seção 2.
2. Confirmar branch, commit de `main`, PRs abertas, status CI e deployments Vercel.
3. Consultar Supabase em modo read-only: status, tabelas, owners, grants efetivos, default ACLs, sequences, functions, policies, triggers, migrations e advisors.
4. Exportar/registrar evidências não sensíveis e comparar com a auditoria de 04/12.
5. Identificar mudanças posteriores, migrações aplicadas manualmente e divergências ainda abertas.
6. Definir ambiente de staging isolado ou estratégia equivalente aprovada.

**Aceite:** baseline versionado, findings classificados como confirmado/resolvido/novo/não verificável; nenhuma escrita no banco.

**Gate:** se o projeto não estiver estável ou as evidências forem insuficientes, parar. Não avançar para DDL.

### GROK-01 — Reconciliação prévia e preparação de banco (read-only)

**Objetivo:** eliminar incertezas sobre o estado remoto e local antes de redigir ou aplicar qualquer mudança.

Tarefas:
1. Revalidar em modo read-only o histórico remoto, migrations locais, funções, triggers, policies, owners, grants, default ACLs, sequences e advisors.
2. Comparar cada migration local com a remota por conteúdo e efeito, não apenas timestamp/nome.
3. Inventariar todas as policies existentes por tabela, comando, role, expressão USING e WITH CHECK. Policies permissivas podem combinar por OR; criar uma policy restritiva sem remover as antigas não garante restrição.
4. Identificar todos os roles criadores de objetos e seus default privileges.
5. Revisar a migration proposta de hardening contra o inventário real, incluindo policies antigas, assinaturas/owners das funções e privilégios herdados.
6. Produzir matriz antes/depois por role e objeto, plano de staging, validação, rollback e critérios de parada.
7. Não executar DDL, DML, GRANT, REVOKE, seed, db push, migration repair ou scripts de aplicação nesta fase.

**Aceite:** drift documentado; inventário completo de policies e ACLs; migration revisada contra o estado real; plano de staging/rollback aprovado.

**Gate:** sem inventário completo e sem staging/estratégia isolada aprovada, GROK-02 não pode começar.

### GROK-02 — Hardening Supabase: grants, RLS e funções (crítico)

**Objetivo:** remover privilégios públicos excessivos e limitar cada papel ao mínimo necessário.

Tarefas:
1. Aplicar em staging a migration revisada e aprovada em GROK-01.
2. Mapear e validar privilégios efetivos de `anon`, `authenticated`, `service_role` e owners em tabelas, sequences, functions e schema.
3. Revogar privilégios indevidos, especialmente `TRUNCATE`, além de INSERT/UPDATE/DELETE/REFERENCES/TRIGGER que não sejam necessários.
4. Revisar default privileges de todos os roles que efetivamente criam objetos, incluindo `postgres` e `supabase_admin`, sem presumir que ambos tenham o mesmo papel operacional.
5. Revogar acesso público indevido à sequence de pedidos.
6. Definir policies explícitas para leitura somente de categorias, produtos, grupos/opções e zonas publicados/ativos.
7. Manter `orders` e `order_items` privados; escrita de pedido deve ocorrer pelo backend/RPC autorizada, nunca por INSERT público irrestrito.
8. Corrigir `handle_updated_at()` com `SET search_path` fixo e revogar EXECUTE público se não for necessário.
9. Preservar `create_order` acessível somente à identidade server-side prevista.
10. Validar ownership, triggers, RPCs e grants após a migration.
11. Incluir consultas pós-migration reproduzíveis para demonstrar privilégios efetivos.

**Testes obrigatórios em staging:**
- `anon` e `authenticated` não conseguem TRUNCATE nenhuma tabela.
- Papéis públicos não conseguem alterar catálogo, preços, zonas ou pedidos.
- Leitura pública retorna somente registros permitidos.
- Pedidos/itens não podem ser lidos diretamente por clientes.
- Service role/RPC autorizada continua funcionando.
- Nenhum objeto futuro recebe grants públicos excessivos.
- Advisors deixam de apontar findings corrigidos.

**Aceite:** matriz de permissões aprovada, RLS testado por papel, advisors revisados e evidências arquivadas.

**Gate crítico:** não liberar frontend/checkout para operação pública antes da aprovação deste lote. A migration `20261205120000_harden_public_privileges.sql` permanece apenas como proposta: não foi aplicada e exige revisão contra o inventário integral de policies/ACLs e autorização explícita.

### GROK-03 — Reconciliação de migrations e scripts

**Objetivo:** tornar o histórico local e remoto coerente sem reaplicar alterações existentes.

Tarefas:
1. Comparar conteúdo e efeito das migrations remotas e locais, não apenas timestamps.
2. Reconciliar `create_order_rpc`, `create_order_grants`, fix de `handle_updated_at` e migration de seed.
3. Definir migrations de reconciliação sem reexecutar operações já aplicadas.
4. Corrigir `supabase/scripts/apply_remote_full.sql` para não reintroduzir search_path mutável nem grants permissivos.
5. Corrigir scripts de seed e documentação de execução.
6. Registrar sequência de aplicação, pré-condições, backup e plano de rollback.
7. Validar em banco descartável/staging a instalação a partir do zero e a atualização a partir do snapshot existente.

**Aceite:** histórico reconciliado e reproduzível; nenhum preço ou pedido existente é alterado; scripts não reintroduzem vulnerabilidades.

**Gate:** sem reconciliação aprovada, não executar `db push`, repair ou script remoto em produção.

### GROK-04 — Governança de preço pelo painel administrativo

**Objetivo:** garantir que somente o fluxo administrativo autorizado altere preço.

Tarefas:
1. Mapear todos os pontos de escrita de `products.price_cents`: painel, endpoints, RPCs, migrations, seeds e scripts.
2. Manter validação de autorização no servidor, não somente na UI.
3. Restringir escrita de preço ao backend administrativo autorizado.
4. Impedir que endpoints públicos de catálogo e pedidos alterem preço.
5. Criar trilha mínima de auditoria de alteração de preço se o schema atual permitir sem ampliar desnecessariamente o escopo.
6. Garantir que a service role seja usada somente no servidor e com operações limitadas.
7. Validar que deploy, seed e sincronização cadastral preservem preços administrados.

**Testes:**
- Admin autorizado altera preço e persiste no Supabase.
- Cliente anon/authenticated não altera preço.
- Payload adulterado não altera preço.
- Seed e deploy não modificam preço existente.

**Aceite:** painel atual é a única via autorizada de alteração de preço, com validação server-side.

### GROK-05 — Catálogo, fallback e checkout

**Objetivo:** impedir venda com preço ou disponibilidade provisórios.

Tarefas:
1. Revisar `src/hooks/useCatalog.js`, `src/services/catalog.js`, `src/lib/quoteCart.js` e `src/pages/CheckoutPage.jsx`.
2. Identificar o fallback local de catálogo e seus estados (`provisional`, `ready`, erro, vazio, stale).
3. Preservar fallback visual apenas se necessário para contingência, rotulando-o claramente como indisponível para compra.
4. Bloquear finalização se o catálogo não estiver confirmado pelo Supabase.
5. Revalidar IDs, status, disponibilidade e preços antes de enviar o pedido.
6. Se o preço mudar durante a sessão, atualizar o resumo e exigir confirmação do cliente antes de prosseguir.
7. Não usar valores hardcoded como preço comercial.

**Testes:**
- Supabase indisponível: checkout bloqueado.
- Catálogo vazio, stale ou provisional: checkout bloqueado.
- Produto inativo/inexistente: não pode ser comprado.
- Preço alterado durante a sessão: cliente vê o novo total e confirma novamente.
- Catálogo válido: preços exibidos vêm da fonte remota.

**Aceite:** nenhuma compra pode ser concluída com preço provisório ou não confirmado.

### GROK-06 — Pedidos, cálculo server-side, atomicidade e idempotência

**Objetivo:** proteger a integridade do pedido desde o navegador até a persistência.

Tarefas:
1. Revisar `POST /api/orders` e RPC `create_order`.
2. Cliente envia somente IDs, quantidades, seleção de opcionais e dados estritamente necessários; valores monetários enviados pelo navegador não são confiáveis.
3. Backend busca preços e disponibilidade atuais no Supabase e recalcula subtotal, taxas e total.
4. Validar quantidades, limites, opções permitidas, zona, modalidade de entrega/retirada e payload.
5. Persistir cabeçalho, itens e snapshots de forma transacional/atômica.
6. Implementar ou confirmar chave de idempotência para impedir duplicidade em retry/double-click.
7. Preservar snapshots de nome, preço e opções no momento da compra.
8. Garantir que erros parciais não deixem pedido incompleto.
9. Limitar payload, frequência e superfícies de abuso sem inventar regras comerciais.

**Testes:**
- preço/total adulterado no browser;
- produto inativo ou inexistente;
- opção inválida;
- zona inválida;
- retry com mesma chave;
- timeout durante persistência;
- concorrência/double-click;
- pedido histórico após alteração de preço.

**Aceite:** pedido é recalculado no servidor, gravado atomicamente, sem duplicidade e com snapshot imutável.

### GROK-07 — API health, runtime, chaves externas e observabilidade

**Objetivo:** tornar deploy e integrações verificáveis.

Tarefas:
1. Implementar handler real `/api/health` com JSON, status HTTP apropriado e sem revelar segredos/estrutura interna.
2. Ajustar rewrites para que endpoint não caia na SPA.
3. Criar teste de integração verificando status, content-type e schema/body.
4. Alinhar runtime Node entre `package.json`, CI e Vercel, após verificar compatibilidade das dependências; escolher uma versão deliberadamente.
5. Auditar nomes/presença/escopo das variáveis Vercel sem revelar valores.
6. Confirmar chaves Google Maps/Places reais, restritas por domínio/API, quota e billing. Substituir chaves demonstrativas somente com autorização.
7. Implementar logs estruturados sem PII, tokens ou payloads sensíveis.
8. Definir sinais mínimos para falhas Supabase, RPC, catálogo e pedidos.

**Aceite:** health JSON real e testado; runtime consistente; integrações externas com credenciais válidas e restritas; logs sem segredos/PII.

### GROK-08 — Integridade, índices e regras de opcionais

**Objetivo:** fechar pontos de integridade sem otimizações especulativas.

Tarefas:
1. Avaliar índices de cobertura para FKs de grupos/opções com plano de consulta.
2. Verificar duplicidade e contrato de unicidade de `orders.order_number` antes de adicionar constraint.
3. Avaliar índices unused considerando baixo volume e retenção de histórico; não remover somente por advisor.
4. Implementar regras min/max de opcionais antes de ativar grupos.
5. Verificar consistência entre produto, grupo, opção, preço adicional e disponibilidade.
6. Só implementar distância/geocodificação de entrega se a regra comercial e fonte de dados estiverem definidas.

**Aceite:** constraints e índices justificados por integridade/consulta; opcionais obedecem limites; nenhuma regra comercial inventada.

### GROK-09 — QA integrado, segurança e validação visual

**Objetivo:** comprovar que os fluxos funcionam juntos.

Tarefas:
1. Executar instalação limpa e `npm run check`.
2. Executar testes unitários/integrados existentes e ampliar cobertura dos casos críticos.
3. Executar `npm run test:e2e` com Chromium.
4. Testar fluxos admin, catálogo, sacola, checkout, criação de pedido e contingência.
5. Testar permissões por papel no Supabase.
6. Validar desktop e mobile, incluindo larguras 390 px e 1280 px quando aplicáveis.
7. Revisar teclado, acessibilidade, console, overflow e screenshots em resolução integral.
8. Repetir todos os testes após qualquer correção.
9. Criar pedido de teste somente em ambiente isolado ou após autorização explícita.
10. Registrar evidências, resultados e limitações.

**Aceite:** todos os critérios críticos passam; falhas não são ocultadas nem testes enfraquecidos para obter verde.

### GROK-10 — Pré-lançamento e operação controlada

**Objetivo:** liberar somente após evidências e decisões comerciais.

Checklist:
- [ ] Hardening Supabase aprovado e verificado.
- [ ] Migrations reconciliadas e rollback documentado.
- [ ] Preços comerciais reais fornecidos/aprovados pelo responsável.
- [ ] Categorias, produtos, imagens, disponibilidade e opcionais revisados.
- [ ] Zonas, taxas e regras de entrega/retirada confirmadas.
- [ ] Checkout bloqueia qualquer preço não confirmado.
- [ ] Pedidos recalculados e persistidos atomicamente.
- [ ] Privacidade, retenção e acesso a dados pessoais definidos.
- [ ] Health check, runtime, secrets e chaves externas validados.
- [ ] CI, E2E, QA visual e smoke test aprovados.
- [ ] Vercel Preview revisada antes do deploy Production.
- [ ] Plano de rollback e responsável operacional definidos.
- [ ] Aprovação explícita para ativar operação comercial.

**Aceite:** lançamento autorizado por responsável humano, com evidências e rollback disponíveis.

## 6. Dependências e ordem

Ordem padrão:
`GROK-00 → GROK-01 → GROK-02 → GROK-03 → GROK-04 → GROK-05 → GROK-06 → GROK-07 → GROK-08 → GROK-09 → GROK-10`

A ordem só pode mudar com justificativa técnica documentada. GROK-01 é bloqueador de segurança. GROK-02 é bloqueador de mudanças de banco. GROK-03/04/05 são dependentes da segurança e do modelo de dados reconciliado.

## 7. Estratégia Git e entregas

- Um lote por branch/PR; não concentrar todo o programa em uma PR gigante.
- Criar branches a partir da `main` atualizada.
- PR deve listar lote, risco, arquivos, migrations, plano de rollback, testes e evidências.
- Exigir revisão do diff e CI.
- Merge somente após aceite do lote e autorização conforme governança do repositório.
- Atualizar `GUIA.md` quando arquitetura/estado técnico mudar.
- Atualizar `ROADMAP.md` somente quando houver evidência de implementação e validação.
- Atualizar `TURQUIA_AI_CONTEXT.md` com resumo e links para o plano e auditorias.
- Registrar cada checkpoint: concluído, implementado aguardando auditoria, bloqueado ou não iniciado.

## 8. Modelo de checkpoint obrigatório

Para cada lote, registrar:
- ID e objetivo;
- branch, PR e commit;
- diagnóstico confirmado;
- arquivos alterados;
- migration/SQL envolvido;
- testes executados e resultados;
- evidências de staging/produção;
- riscos residuais;
- rollback;
- status do aceite;
- próxima ação permitida.

## 9. Estado deste plano

Este documento é um **plano de implementação**, não evidência de execução. Nenhum lote GROK foi implementado ou aprovado por este documento. Nenhum SQL, migration, seed, preço, pedido, segredo, variável Vercel ou configuração de produção foi alterado ao criar o plano.

**Próximo passo:** executar somente GROK-00 e GROK-01, ambos sem escrita no banco. GROK-02 exige migration revisada, inventário integral de policies, staging e autorização operacional explícita. Nenhum lote funcional ou alteração de produção está autorizado por este documento.


---

## 10. Revalidação read-only — 05/12/2026 (BRT)

Esta seção registra a consulta posterior à auditoria de 04/12. O objetivo foi confirmar o estado do projeto e verificar grants efetivos, sem alterar dados ou configuração.

### 10.1 Estado do projeto e migrations remotas

- Projeto Supabase `turquia-lanches`, ref `sxpsewnfgpkppqivzvcc`: status retornado `ACTIVE_HEALTHY`.
- Histórico remoto observado (cinco versões):
  - `20261121205545 init_schema`
  - `20261121211412 delivery_zones_and_triggers`
  - `20261122220703 create_order_rpc`
  - `20261122220715 fix_handle_updated_at_search_path`
  - `20261128055419 create_order_grants`
- O drift com o inventário local continua exigindo reconciliação por conteúdo e efeito. Não inferir equivalência apenas pelo nome ou timestamp.

### 10.2 Privilégios efetivos confirmados

A consulta read-only às sete tabelas públicas confirmou que `anon`, `authenticated` e `service_role` aparecem com SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER em:
`categories`, `products`, `product_option_groups`, `product_options`, `delivery_zones`, `orders` e `order_items`.

A checagem específica confirmou `anon_truncate = true` e `auth_truncate = true` para as sete tabelas. Também foram retornados privilégios de leitura/escrita de `anon` nas tabelas. Nenhuma linha de privilégio para o pseudo-role `PUBLIC` apareceu no resultado dessa consulta; isso **não** substitui a análise de privilégios herdados, schema, funções, sequences ou default ACLs.

### 10.3 Limites desta revalidação

- O lote inicial do script de auditoria não preservou todos os result sets no retorno; as queries 4, 5 e 8 foram executadas individualmente para recuperar os resultados solicitados.
- Portanto, esta confirmação não declara que todas as consultas do script foram inspecionadas novamente em 05/12.
- Não foram executados DDL, DML, GRANT, REVOKE, seed, migration, reset, `db push` ou `migration repair`.
- A migration `supabase/migrations/20261205120000_harden_public_privileges.sql` **não foi aplicada**. Continua proibido tratá-la como pronta para produção sem revisão do inventário integral de policies e ACLs e autorização específica.
- O fato de RLS estar habilitado não mitiga o risco de `TRUNCATE`; este privilégio precisa ser removido e comprovadamente negado aos papéis públicos antes de qualquer lançamento.

### 10.4 Decisões de sequência e critérios adicionais

1. A reconciliação prévia (GROK-01) passa a preceder a aplicação do hardening (GROK-02).
2. O inventário de policies deve incluir policies antigas e permissivas; adicionar policies novas sem remover as conflitantes não garante restrição.
3. A migration de hardening deve tratar default privileges para todos os roles criadores relevantes, incluindo `postgres` e `supabase_admin`, conforme evidência atual.
4. A reconciliação efetiva das migrations/scripts (GROK-03) não pode reaplicar RPCs, grants, fixes ou seeds já existentes no remoto.
5. Seeds não podem atualizar `price_cents` em conflito nem substituir preços administrados.
6. O plano não autoriza qualquer alteração no Supabase de produção, preço, pedido, segredo ou variável Vercel.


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


---

## 11. Decisão vigente: custo adicional zero e prioridade funcional — 05/12/2026 (BRT)

Decisão explícita do responsável: preparar a base de dados do produto final e priorizar funcionalidade, sem custo incremental.

- Não criar branch Supabase paga, projeto adicional, serviço, assinatura ou recurso faturável.
- GROK-02 (hardening global) permanece **adiado**. A migration candidata `20261205120000_harden_public_privileges.sql` não foi aplicada.
- A prioridade funcional não declara o banco seguro. Permanecem findings de privilégios públicos nas tabelas existentes e search_path da RPC.
- Usar o projeto Supabase atual, sem apagar/recriar estruturas ou dados existentes.
- Testes de escrita devem usar transações com rollback e dados sintéticos; não criar pedidos reais nem alterar preços comerciais.
- Se uma operação puder gerar custo incremental, parar antes e informar o valor.
- Esta seção atualiza instruções anteriores deste plano que proibiam toda e qualquer escrita: alterações aditivas, não destrutivas e diretamente relacionadas ao produto final podem ser executadas mediante autorização explícita do responsável.

## 12. Checkpoint GROK-03 — preparação funcional do schema — 05/12/2026 (BRT)

### 12.1 Baseline remoto antes da alteração

Projeto `turquia-lanches`, ref `sxpsewnfgpkppqivzvcc`, PostgreSQL 17.12, região `sa-east-1`, status `ACTIVE_HEALTHY`.

Contagens confirmadas por SQL read-only antes da migration:
- 5 categorias;
- 18 produtos;
- 0 grupos de opcionais e 0 opções;
- 3 zonas de entrega;
- 1 pedido e 1 item histórico.

As tabelas existentes já cobriam categorias, produtos, grupos/opções, zonas, pedidos e itens. Não havia necessidade de recriar o schema.

### 12.2 Migration aplicada

- Versão remota: `20261205203942`.
- Nome: `grok_03_order_option_snapshots`.
- Arquivo versionado nesta branch: `supabase/migrations/20261205203942_grok_03_order_option_snapshots.sql`.
- Branch GitHub: `feat/grok-03-supabase-order-options`; PR draft #85: https://github.com/lnpott/Turquia-Marica/pull/85. Não houve merge para main.
- Migration aplicada com sucesso no projeto Supabase existente, sem custo adicional de infraestrutura.

Alterações aditivas:
1. Criada `public.order_item_options` para snapshots históricos de adicionais: ID original opcional, nome, preço unitário, quantidade e total.
2. Criados índices para consulta dos snapshots e para a FK `product_options.group_id`.
3. Adicionada constraint em `product_option_groups`: mínimo não negativo, máximo ao menos 1 e mínimo menor/igual ao máximo.
4. RLS habilitado na nova tabela; acesso de cliente público revogado e acesso operacional concedido a `service_role`.
5. RPC `create_order(jsonb)` atualizada para:
   - exigir quantidade inteira entre 1 e 20;
   - validar tipo de array e IDs de opcionais;
   - rejeitar IDs duplicados;
   - validar se os opcionais estão ativos e pertencem ao produto;
   - respeitar `min_selection` e `max_selection` de cada grupo;
   - recalcular adicionais e totais no banco;
   - persistir snapshots de nome/preço dos opcionais em `order_item_options`;
   - manter `order_items.selected_options` como array legado de IDs;
   - devolver os snapshots na resposta e no replay idempotente.
6. Mantidos os dados existentes, preços, pedidos, itens históricos, zonas e categorias.

### 12.3 Testes e verificação pós-migration

- `list_migrations` confirmou a versão remota `20261205203942 grok_03_order_option_snapshots`.
- `list_tables` confirmou a nova tabela, FK para `order_items`, colunas e RLS habilitado.
- Verificação de privilégios confirmou: anon sem SELECT, authenticated sem SELECT e service_role com SELECT na nova tabela.
- Teste transacional com produto existente, grupo/opção sintéticos e cliente fictício confirmou gravação do snapshot do adicional e cálculo de subtotal de 3.324 centavos, taxa da zona de 500 centavos e total de 3.824 centavos.
- Segundo cenário confirmou rejeição quando um grupo exige seleção mínima e o cliente envia lista vazia.
- Os testes foram executados dentro de transação e revertidos. Contagens finais: 5 categorias, 18 produtos, 0 grupos, 0 opções, 3 zonas, 1 pedido, 1 item e 0 snapshots persistentes de teste.
- A sequence `orders_order_number_seq` avançou durante os testes com rollback (comportamento normal de sequences PostgreSQL, que não são revertidas). O próximo número terá lacunas; nenhum pedido foi persistido.

### 12.4 Limites e pendências funcionais

- A aplicação em `main` ainda não foi adaptada para exibir os snapshots normalizados no painel administrativo e na confirmação/WhatsApp. Próxima etapa: atualizar `api/admin.js`, `api/orders.js` e os componentes consumidores.
- O mapeamento de erros de negócio da API precisa incluir `OPTION_SELECTION_LIMIT`, `DUPLICATE_OPTIONS`, `INVALID_ORDER_ITEM` e `INVALID_ORDER_PAYLOAD`, evitando respostas genéricas 500.
- Não há grupos/opções comerciais cadastrados; não inventar adicionais. A nova estrutura está pronta para receber dados confirmados.
- Os 18 preços atuais continuam em R$ 14,12 (valor de teste), não preços comerciais. Não publicar como catálogo oficial.
- O checkout solicita que o cliente escolha uma zona. `create_order` continua registrando o limite máximo da zona em `delivery_radius_km`, não uma distância geográfica calculada para o endereço. Não declarar cálculo geográfico automático.
- Taxas e zonas existentes não foram alteradas.
- A função `create_order` permanece SECURITY DEFINER com `search_path=public`; finding conhecido, fora do escopo desta migration funcional. GROK-02 continua adiado.
- Histórico local/remoto das migrations anteriores continua divergente e requer reconciliação documental; esta nova versão foi adicionada ao histórico remoto.

### 12.5 Estado após este checkpoint

- GROK-00/GROK-01: concluídos no escopo documentado.
- GROK-02: adiado por decisão de custo zero.
- GROK-03: fundação de snapshots e validação de opcionais aplicada e testada; reconciliação integral do histórico anterior ainda pendente.
- GROK-04 a GROK-10: não concluídos.
- Nenhum merge foi feito. A migration está versionada em branch separada e deve passar por revisão/PR antes de integrar à `main`.
- Nenhum preço, pedido histórico, item histórico, segredo, variável Vercel ou deployment foi alterado.

**Próximo passo:** alinhar a API e o painel ao novo snapshot de opcionais, testar os fluxos de pedido e só depois avançar para a governança de preços e catálogo.


---

## 13. Consolidação dos PRs #84 e #85 — 05/12/2026

Auditoria técnica: [CONSOLIDACAO_PRS_GROK_2026-12-05.md](CONSOLIDACAO_PRS_GROK_2026-12-05.md). Registro de consultas read-only no Supabase: [Notebook GROK]( https://supabase.com/dashboard/project/sxpsewnfgpkppqivzvcc/explorer/notebook/01def04a-0eae-4495-8775-803de1cf979c ).

- PR #85 foi integrado à `main` por squash após confirmação de que a migration `20261205203942_grok_03_order_option_snapshots` já estava aplicada no projeto Supabase principal. O merge sincroniza o repositório com o schema remoto; não reaplica DDL nem modifica dados existentes.
- PR #84 continua separado e adiado. Nenhuma migration de hardening foi aplicada.
- A migration GROK-03 está aplicada e versionada em `main`; integração da aplicação segue pendente: API de pedidos, painel admin, confirmação e WhatsApp precisam consumir snapshots e mapear erros de validação.
- CI anterior: quality passou; Supabase Preview skipped. Exigir QA funcional antes de considerar o lote de aplicação concluído.
- Custo adicional zero. Não criar branches/projetos pagos, não cadastrar opcionais fictícios, não alterar preços ou pedidos históricos.

Próximo passo: branch funcional para integrar os consumidores da nova estrutura e testar em ambiente existente. Não mesclar #84.
