# PLANO GROK — Implementação integral e preparação para lançamento

**Identificador:** GROK  
**Projeto:** Turquia Lanches  
**Status:** GROK-00/GROK-01 concluídos em 05/12/2026 no escopo read-only; GROK-02 adiado por decisão de custo zero; GROK-03 a GROK-10 priorizados para funcionalidade  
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

**Próximo passo vigente (decisão de 05/12/2026, seção 12):** iniciar GROK-03 pela reconciliação documental e estática das migrations/scripts, sem aplicar SQL ao banco. GROK-02 está adiado por decisão explícita de custo zero. A seção 12 prevalece sobre instruções anteriores deste documento que indiquem criação de staging pago ou prioridade imediata de hardening.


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

## 11. Preparação GROK-02 e revalidação de segurança — 05/12/2026 (BRT)

### 11.1 Estado Git
- Branch de trabalho: `fix/grok-02-hardening-staging`, criada a partir de `main`.
- PR #83 já está integrada; a referência auditada de main no checkpoint GROK-00/01 é `026040bf6966d9268755c150a6454bbc2499b6d3`.
- A branch contém uma revisão da migration de hardening e um script SQL de verificação read-only.
- Migration revisada: `supabase/migrations/20261205120000_harden_public_privileges.sql`.
- Verificação adicionada: `supabase/scripts/verify_grok_02_hardening.sql`.

### 11.2 Revalidação read-only do banco
Consultas SELECT foram executadas no projeto principal `sxpsewnfgpkppqivzvcc`. Nenhuma escrita foi feita.

Findings atuais confirmados:
- `anon` e `authenticated` têm privilégios de INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER e MAINTAIN nas sete tabelas públicas.
- As cinco policies atuais são SELECT. Quatro permitem `USING (true)`; a policy de zonas limita por `active = true`.
- `orders` e `order_items` não têm policies e devem continuar sem acesso direto das roles públicas.
- `orders_order_number_seq` concede USAGE, SELECT e UPDATE a `anon` e `authenticated`.
- `create_order(jsonb)` é SECURITY DEFINER, owner `postgres`, com `search_path=public`; ACL observada mantém EXECUTE para `postgres` e `service_role`.
- `handle_updated_at()` está com `proconfig=NULL` e EXECUTE concedido a `anon` e `authenticated`.
- Default ACLs no schema `public` concedem privilégios amplos para objetos criados por `postgres` e `supabase_admin`, incluindo tabelas, sequences e functions.
- Os grants explícitos de `service_role` nas tabelas e sequence foram observados e a migration foi estruturada para não revogá-los.

### 11.3 Revisão aplicada à migration candidata
A migration foi revisada para:
1. Revogar todos os privilégios de `anon`, `authenticated` e `PUBLIC` nas sete tabelas, removendo também TRUNCATE/MAINTAIN.
2. Conceder somente SELECT nas cinco tabelas de catálogo e zonas.
3. Substituir as cinco policies permissivas por predicados de status ativo e zona ativa.
4. Manter `orders` e `order_items` sem grants/policies para clientes públicos.
5. Revogar privilégios públicos da sequence de pedidos.
6. Restringir EXECUTE de `create_order(jsonb)` a `service_role`.
7. Revogar EXECUTE público de `handle_updated_at()`.
8. Definir `search_path = ''` em `create_order(jsonb)` e `handle_updated_at()`; os objetos da função de pedido já são referenciados com schema `public` explícito e os built-ins pertencem a `pg_catalog`.
9. Revogar default privileges de tabelas, sequences e functions para `anon`, `authenticated` e `PUBLIC`, nos dois roles criadores observados: `postgres` e `supabase_admin`.

### 11.4 Verificação preparada
O arquivo `supabase/scripts/verify_grok_02_hardening.sql` contém somente SELECTs para conferir:
- privilégios efetivos de mutação/administração nas sete tabelas;
- leitura apenas nas cinco tabelas permitidas;
- sequence de pedidos;
- EXECUTE e search_path das duas funções;
- policies existentes;
- default ACLs dos roles criadores.

Critérios de aceite: nenhum privilégio público de mutação nas sete tabelas; SELECT somente nas cinco tabelas de catálogo/zonas; sequence negada às roles públicas e preservada para service_role; RPC executável somente por service_role; search_path vazio nas funções; nenhuma policy em orders/order_items; nenhum default grant público indevido.

### 11.5 Estado de staging, custo e bloqueio
- A listagem de branches Supabase retornou somente `main`, com status `MIGRATIONS_FAILED`; o preview associado aparece `ACTIVE_HEALTHY`. Essa divergência precisa ser esclarecida durante o bootstrap isolado.
- Custo retornado para uma branch Supabase: **US$ 0,01344/hora**, aproximadamente **US$ 9,81 por 30 dias** em execução contínua.
- A branch Supabase ainda não foi criada. A criação depende da confirmação explícita do custo informado.
- Não foi aplicada migration, DDL, GRANT, REVOKE, seed, DML, reset ou migration repair no projeto principal.
- Não houve alteração de preços, pedidos, secrets, variáveis Vercel ou deployment.

### 11.6 Status real do GROK-02
- Preparação documental e revisão estática da migration: concluídas nesta branch.
- Execução SQL em staging: pendente.
- Testes por roles `anon`, `authenticated` e `service_role`: pendentes.
- Teste funcional da RPC em transação isolada com rollback: pendente.
- Advisors pós-migration: pendentes.
- Rollback ensaiado: pendente.
- Aprovação para produção: não concedida e fora do escopo desta execução.

**Próxima ação:** após confirmação do custo da branch Supabase, criar staging isolado, verificar se o bootstrap das migrations é consistente, aplicar a migration revisada somente nesse ambiente e executar o script de verificação. Se o bootstrap falhar ou exigir reconciliação destrutiva, interromper e registrar o bloqueio; não usar reset/repair para forçar a criação.


---

## 12. Decisão operacional: custo adicional zero e prioridade funcional — 05/12/2026 (BRT)

**Decisão explícita do responsável pelo projeto:** não contratar staging, não criar branch Supabase paga e não assumir qualquer custo adicional de infraestrutura. A prioridade imediata passa a ser a funcionalidade do Turquia Lanches, utilizando somente os recursos e ambientes já existentes.

Esta decisão altera a ordem operacional do plano, mas não apaga os findings de segurança nem transforma o banco atual em ambiente seguro.

### 12.1 Restrições financeiras e de ambiente
- Custo adicional aprovado: **R$ 0 / US$ 0**.
- Não criar branches Supabase pagas, projetos adicionais, serviços, assinaturas ou recursos com cobrança incremental.
- Manter o projeto Supabase existente, Vercel e GitHub nos planos/recursos já contratados.
- Antes de qualquer ação que possa gerar cobrança, interromper e solicitar aprovação.
- Não fazer reset, migration repair, seed global ou operação destrutiva para contornar o estado atual do histórico.

### 12.2 Estado do GROK-02
- GROK-02 fica **adiado**, não cancelado e não concluído.
- A migration candidata `supabase/migrations/20261205120000_harden_public_privileges.sql` e o verificador `supabase/scripts/verify_grok_02_hardening.sql` permanecem no branch/PR como artefatos de preparação, sem aplicação.
- Não executar esses scripts no Supabase existente como consequência desta decisão.
- O finding de privilégios excessivos, inclusive TRUNCATE para `anon`/`authenticated`, permanece conhecido e documentado.
- A decisão de priorizar funcionalidade não equivale a aceitar que o sistema esteja seguro para exposição pública. Evitar novas operações públicas privilegiadas e não declarar segurança aprovada.

### 12.3 Nova ordem de trabalho
A sequência operacional passa a ser:

1. **GROK-03 — Reconciliação de migrations:** primeiro mapear e comparar o histórico local/remoto; priorizar correções de repositório e scripts sem escrita no banco. Qualquer DDL/DML no banco existente exige análise de impacto, backup/rollback viável e autorização específica.
2. **GROK-04 — Administração e preços:** garantir que o fluxo administrativo existente grave e leia os preços corretamente. Não inventar nem substituir preços comerciais; preservar os dados atuais.
3. **GROK-05 — Catálogo e checkout:** garantir carregamento confiável do Supabase, estados de erro/vazio e impedir checkout com preços provisórios ou não confirmados.
4. **GROK-06 — Pedidos:** validar cálculo server-side, persistência, integridade e fluxo de confirmação. Testes não devem gerar pedidos reais; usar mocks, testes unitários, fixtures locais ou transações com rollback apenas quando comprovadamente suportadas.
5. **GROK-07 — Health, runtime e integrações:** corrigir endpoints e configurações usando recursos existentes, sem contratar serviços.
6. **GROK-08 — Integridade e regras de negócio:** revisar opcionais, relações e consistência sem introduzir custos ou regras comerciais inventadas.
7. **GROK-09 — QA integrado:** executar checks, testes automatizados, E2E e validação visual em ambiente local/preview existente, evitando dados reais.
8. **GROK-10 — Preparação operacional:** registrar limitações, critérios pendentes e riscos. Não declarar lançamento seguro enquanto GROK-02 permanecer adiado.

GROK-00 e GROK-01 permanecem concluídos no escopo já documentado. GROK-02 fica adiado por decisão financeira. GROK-03 a GROK-10 tornam-se a trilha prioritária de funcionalidade, cada lote com branch/PR/commit e evidências.

### 12.4 Regras de execução funcional
- Priorizar testes locais, mocks, fixtures e previews existentes.
- Usar o Supabase atual somente para inspeções read-only até que uma alteração concreta seja analisada e autorizada.
- Não criar pedidos, alterar preços, modificar dados comerciais ou executar migrations no banco de produção sem autorização específica para aquela operação.
- Não enfraquecer validações de preço, checkout ou pedidos para contornar falhas.
- Não adicionar novos serviços externos ou dependências pagas.
- Registrar separadamente: funcionalidade implementada, testes executados, testes bloqueados e riscos residuais.
- Toda IA/agente deve ler esta seção antes de executar tarefas GROK.

### 12.5 Gate financeiro obrigatório
Se qualquer ferramenta, branch, deploy, teste ou integração indicar custo incremental, interromper antes da criação/execução e apresentar o valor. Nenhum custo adicional está autorizado por esta decisão.

**Próxima ação:** iniciar GROK-03 pela reconciliação documental e estática das migrations e scripts, sem aplicar alterações no banco até apresentar o diff e o impacto esperado.
