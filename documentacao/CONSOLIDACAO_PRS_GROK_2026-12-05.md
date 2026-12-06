# Consolidação técnica dos PRs GROK — 05/12/2026

**Repositório:** lnpott/Turquia-Marica  
**Base auditada:** `main` em `c13481bbcdb637e065d85b595c3e9004bd7f0664`  
**Branch deste registro:** `docs/grok-pr-consolidation-2026-12-05`  
**Escopo:** revisão read-only dos PRs #84 e #85, seus diffs, commits, status de CI, documentação, migration funcional e compatibilidade com a aplicação.  
**Decisão:** registrar e consolidar. Nenhum merge foi executado nesta auditoria.

## 1. Estado executivo

Há dois PRs draft abertos, ambos partindo da mesma base `main`, sem divergência em relação à base no momento da consulta:

| PR | Tema | Estado | Diff | CI |
|---|---|---|---|---|
| [#84](https://github.com/lnpott/Turquia-Marica/pull/84) | Preparação de hardening GROK-02 | Open, draft, mergeable | 7 commits, 4 arquivos, +316/-33 | quality success; Vercel preview comment success; Supabase Preview skipped |
| [#85](https://github.com/lnpott/Turquia-Marica/pull/85) | Schema funcional GROK-03 para snapshots de opcionais | Open, draft, mergeable | 5 commits, 3 arquivos, +471/-0 | quality success; Vercel preview comment success; Supabase Preview skipped |

Os dois PRs estão **não merged**. O #84 permanece proposta de hardening adiada. O #85 contém a migration já aplicada no Supabase principal, mas ainda não integrada à `main`. A branch `main` está, portanto, atrás do schema remoto quanto à versão `20261205203942`.

O fato de ambos estarem marcados como mergeable/clean não equivale a aprovação funcional nem a validação de banco. Os checks verdes são evidência de CI do repositório; o check Supabase Preview foi skipped.

## 2. PR #84 — hardening GROK-02

- Branch: `fix/grok-02-hardening-staging`
- Head observado: `5f0094f1e5a97f7bc0bf9f276fbfea27ff2b430b`
- Base: `main` / `c13481bbcdb637e065d85b595c3e9004bd7f0664`
- Arquivos: `TURQUIA_AI_CONTEXT.md`, `documentacao/PLANO_GROK_IMPLEMENTACAO.md`, `supabase/migrations/20261205120000_harden_public_privileges.sql`, `supabase/scripts/verify_grok_02_hardening.sql`.

### Conteúdo técnico
A migration candidata:
1. Revoga privilégios públicos de mutação/administração nas sete tabelas então existentes.
2. Reabre somente SELECT para catálogo e zonas.
3. Recria policies de leitura com predicados de status ativo.
4. Mantém `orders` e `order_items` sem acesso direto de clientes públicos.
5. Revoga privilégios públicos da sequence de pedidos.
6. Restringe EXECUTE da RPC `create_order(jsonb)` a `service_role`.
7. Revoga EXECUTE público de `handle_updated_at()`.
8. Define `search_path = ''` nas duas funções.
9. Revoga default privileges públicos de tabelas, sequences e functions para os roles criadores `postgres` e `supabase_admin`.

O script `verify_grok_02_hardening.sql` é read-only e verifica privilégios efetivos, sequence, EXECUTE/search_path, policies e default ACLs.

### Avaliação
- A proposta está coerente com os findings de privilégios excessivos documentados na auditoria.
- A migration não foi aplicada nem validada em staging.
- O verificador contém consultas de diagnóstico, mas seus resultados ainda não existem para uma execução pós-hardening.
- O diff cobre as sete tabelas originais. A nova tabela `order_item_options` introduzida pelo #85 possui grants/RLS próprios na migration #85; essa interação deve ser explicitamente incluída na revisão final do hardening, especialmente quanto a default ACLs e privilégios efetivos.
- Alterar o search_path da RPC para vazio exige confirmar que todas as referências a objetos de aplicação estão qualificadas. A versão da função deve ser lida em conjunto com a versão funcional do #85 antes de qualquer aplicação.
- A PR contém documentação histórica que primeiro descreve staging pago como dependência e depois registra a decisão de custo zero. A seção posterior de decisão prevalece, mas a documentação consolidada deve evitar deixar a instrução antiga parecendo vigente.

### Decisão
**GROK-02 ADIADO.** Não aplicar a migration, não criar staging pago, não executar GRANT/REVOKE global e não fazer merge por consequência desta auditoria. O finding de privilégios excessivos continua aberto. Custo adicional autorizado permanece R$ 0 / US$ 0.

## 3. PR #85 — preparação funcional GROK-03

- Branch: `feat/grok-03-supabase-order-options`
- Head observado: `5374cd02a6d5f4566a542988a31990b1c2abc786`
- Base: `main` / `c13481bbcdb637e065d85b595c3e9004bd7f0664`
- Arquivos: `TURQUIA_AI_CONTEXT.md`, `documentacao/PLANO_GROK_IMPLEMENTACAO.md`, `supabase/migrations/20261205203942_grok_03_order_option_snapshots.sql`.

### Conteúdo técnico
A migration:
- Cria `public.order_item_options` para snapshots históricos de nome, preço unitário, quantidade e total dos opcionais.
- Cria índices para a nova tabela e para `product_options.group_id`.
- Adiciona constraint de limites de seleção aos grupos.
- Habilita RLS na nova tabela; revoga acesso de `anon`, `authenticated` e `PUBLIC`; concede SELECT/INSERT/UPDATE/DELETE a `service_role`.
- Substitui `public.create_order(jsonb)` para validar payload, quantidade, IDs duplicados, disponibilidade e associação dos opcionais, limites min/max, recalcular valores no servidor e gravar snapshots.
- Preserva `order_items.selected_options` como array legado de IDs.
- Retorna snapshots no fluxo de criação e no replay idempotente.

### Evidência de execução no banco
O histórico remoto registra a versão `20261205203942 grok_03_order_option_snapshots`. A verificação pós-migration confirmou tabela, FK, índices, constraint e RLS. Privilégios da nova tabela: anon sem SELECT, authenticated sem SELECT, service_role com SELECT.

Testes sintéticos transacionais e revertidos:
- snapshot do adicional foi gravado dentro da transação;
- subtotal 3.324 centavos, taxa 500 centavos, total 3.824 centavos;
- grupo com seleção mínima obrigatória rejeitou carrinho sem opção;
- contagens finais preservadas: 5 categorias, 18 produtos, 0 grupos, 0 opções, 3 zonas, 1 pedido, 1 item e 0 snapshots de teste.
- A sequence de numeração de pedidos avançou apesar do rollback, pois sequences PostgreSQL não são transacionais. Isso pode gerar lacunas, sem pedido persistido.

Não houve alteração de preços, pedidos históricos, itens históricos, categorias ou zonas. Não houve seed comercial.

### Avaliação estática e lacunas de integração
A aplicação em `main` ainda não consome completamente o novo contrato:
1. `api/orders.js` não mapeia os novos erros `OPTION_SELECTION_LIMIT`, `DUPLICATE_OPTIONS`, `INVALID_ORDER_ITEM` e `INVALID_ORDER_PAYLOAD`; alguns erros de validação do banco podem acabar como 500 genérico.
2. O mapeamento de resposta em `api/orders.js` devolve produto, quantidade e valores, mas descarta `option_snapshots`. Isso afeta a confirmação e qualquer consumidor que dependa da resposta da API.
3. `api/admin.js` ainda precisa consultar `order_item_options` e incluir os snapshots na resposta dos pedidos para o painel.
4. Confirmação/WhatsApp e componentes consumidores precisam exibir nomes, quantidades e valores dos adicionais.
5. O fluxo de replay idempotente também precisa ser testado ponta a ponta, pois a RPC retorna snapshots nesse caso, mas a API atual os remove ao normalizar a resposta.
6. O payload real do checkout precisa ser comparado com o contrato `optionIds` da RPC e com as validações frontend/backend. Não assumir compatibilidade sem teste.
7. Não existem grupos/opções comerciais cadastrados. Não inventar adicionais.
8. Os 18 produtos continuam com R$ 14,12 como valor de teste, não preço oficial.
9. O checkout recebe zona escolhida manualmente. `delivery_radius_km` armazena o limite máximo da zona, não distância geográfica calculada.

### Decisão
GROK-03 tem a fundação de banco aplicada e testada, mas a integração de aplicação está incompleta. Não declarar GROK-03 integralmente concluído. Manter #85 em draft até concluir integração, testes e revisão. Não fazer merge automático.

## 4. Relação entre os PRs e ordem correta

Os PRs são independentes na árvore Git e ambos partem da mesma base `main`. O #84 não contém a migration funcional #85, e o #85 não contém a proposta de hardening #84. Portanto, não tratar um PR como se já incorporasse o outro.

Ordem funcional recomendada:
1. Preservar #84 como proposta adiada e não aplicar.
2. Continuar a integração da aplicação com o schema já aplicado pelo #85, em branch funcional própria ou atualização controlada do #85.
3. Antes de qualquer integração futura do hardening, revisar a migration #84 contra o schema final, incluindo `order_item_options`, e validar que a função que recebe search_path vazio é a versão mais recente da RPC.
4. Fazer merge apenas por autorização explícita, após diff final, CI e validação do contrato.

A migration #85 já está no banco principal. Reverter ou apagar sua versão remota não é a estratégia. O repositório deve ser sincronizado com o estado remoto por migration versionada e merge controlado, sem reset/repair destrutivo.

## 5. Estado consolidado do produto e dados

Baseline pós-migration documentado:
- 5 categorias;
- 18 produtos;
- 0 grupos de opcionais;
- 0 opções;
- 3 zonas de entrega;
- 1 pedido histórico;
- 1 item histórico;
- 0 snapshots temporários.

Restrições comerciais:
- Não publicar R$ 14,12 como preço comercial.
- Não criar seeds nem opcionais fictícios.
- Não modificar pedido ou item histórico.
- Não alterar taxa/zona sem instrução e confirmação.
- Não alegar cálculo geográfico automático de entrega.

Restrições financeiras:
- Custo adicional aprovado: R$ 0 / US$ 0.
- Não criar branch Supabase paga, projeto extra, serviço, assinatura ou recurso faturável.
- Se uma ação indicar custo incremental, interromper antes de executá-la e apresentar o valor.

## 6. Status GROK consolidado

| Lote | Estado real |
|---|---|
| GROK-00 | Concluído no escopo documentado |
| GROK-01 | Concluído no escopo read-only; reconciliação integral do histórico de migrations ainda pendente |
| GROK-02 | Adiado por decisão de custo zero; migration candidata não aplicada |
| GROK-03 | Estrutura de snapshots aplicada e testada; integração da aplicação e reconciliação do histórico anterior pendentes |
| GROK-04 a GROK-10 | Não concluídos |

## 7. Próximas ações permitidas

1. Abrir branch de integração da aplicação a partir da `main` atualizada.
2. Alinhar `api/orders.js`, `api/admin.js`, checkout, confirmação e WhatsApp ao contrato de snapshots.
3. Acrescentar testes unitários/integrados para seleção mínima/máxima, IDs duplicados, opção inativa/pertencente a outro produto, cálculo server-side, resposta inicial e replay idempotente.
4. Executar testes no ambiente local e preview existente, sem criar pedido real nem usar preço de teste como comercial.
5. Fazer revisão do histórico local/remoto de migrations anteriores, comparando conteúdo e efeito. Não resolver drift apenas alterando timestamps ou marcando migration como aplicada sem evidência.
6. Atualizar plano/contexto com cada evidência e manter GROK-02 adiado até decisão explícita.

## 8. Limites desta consolidação

Esta auditoria consultou metadados/diffs/commits/comentários/check-runs dos PRs e leu a migration #85 e arquivos de API em `main`. Não executou testes de aplicação, SQL adicional, deploy, merge, reset, repair, seed ou alteração de dados. O status de CI não substitui teste funcional. A documentação registra os fatos e as pendências sem declarar aprovação de lançamento.


## Registro no Supabase
Notebook persistente de auditoria e consultas somente leitura: https://supabase.com/dashboard/project/sxpsewnfgpkppqivzvcc/explorer/notebook/01def04a-0eae-4495-8775-803de1cf979c


## 9. Adendo de execução — 06/12/2026

Este adendo atualiza as decisões históricas acima com a execução autorizada em 06/12/2026.

- PR #88 (fix/grok-audit-remediation-2026-12-06) reúne a integração da aplicação GROK-03 e a remediação de segurança.
- A migration de hardening foi aplicada no Supabase como versão 20261206192526 / grok_audit_hardening_20261206160000.
- Privilégios públicos de escrita/TRUNCATE foram revogados nas oito tabelas; leitura pública limitada a catálogo ativo e zonas ativas; sequence pública revogada.
- create_order agora fixa search_path vazio; handle_updated_at fixa search_path=pg_catalog; EXECUTE público removido.
- Índice da FK product_option_groups.product_id criado.
- Default ACLs do proprietário postgres corrigidos. O executor não tem membership em supabase_admin; os default ACLs desse proprietário permanecem como pendência administrativa e não foram alterados por elevação de privilégio.
- CI #248 passou em npm run check e npm run test:e2e; preview Vercel READY e smoke tests /api/health 200 e /api/admin 401 sem token.
- A aplicação preserva e exibe snapshots na API, admin, confirmação e WhatsApp. Pedidos antigos sem snapshots permanecem compatíveis.
- Baseline de dados preservado: 5 categorias, 18 produtos, 3 zonas, 1 pedido, 1 item, 0 grupos/opções/snapshots.
- A branch Supabase main continua MIGRATIONS_FAILED; produção permanece ACTIVE_HEALTHY. Nenhum reset/repair foi executado.
- Nenhum preço, pedido histórico, seed, grupo/opção ou recurso pago foi criado/modificado.

Status atualizado: hardening do schema aplicado e verificado; PR #88 merged por squash em `fe6611d`; Vercel Production READY e smoke tests aprovados.


## 10. Adendo — PR #89 auditada, correção #90 integrada — 06/12/2026

- PR #89 reutilizava a branch da PR #88, continha histórico divergente e não oferecia alteração runtime nova a integrar. Foi fechada como duplicada/superseded.
- O finding P2 do Codex era válido: na criação inicial, `create_order` omitia `total_price_cents` do JSON de `option_snapshots`, embora o banco persistisse o total.
- PR #90 corrigiu a normalização na API, preservando total explícito e derivando o total quando ausente; teste unitário para quantidade 3 foi incluído.
- PR #90 merged por squash em `8c08795d45f9f2c0b651de4ed146b8d63d35708a`.
- CI #260 e #261 passaram; Codex review sem findings; Vercel Preview e Production READY; smoke tests `/api/health` 200 e `/api/admin` sem token 401.
- Nenhuma migration, escrita no banco, pedido de teste, seed ou alteração comercial/histórica.
