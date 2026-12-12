# Plano de execução e recuperação — Turquia Lanches

**Data-base:** 11/12/2026 (BRT)  
**Repositório:** `lnpott/Turquia-Marica`  
**Branch-base auditada:** `main`, commit `164f67193f068573d0757ab8c9b67ab947aed46d`  
**Estado:** plano aprovado para orientar a execução; nenhuma etapa técnica deste plano foi executada nesta atualização documental.  
**Orçamento-alvo:** R$ 0 / US$ 0 adicionais. Não contratar serviços, criar recursos pagos ou mudar de plano sem autorização.

> Este é o plano operacional canônico a partir de 11/12/2026. Ele prevalece sobre status e próximos passos antigos encontrados em documentos históricos. Histórico técnico continua útil como evidência daquilo que já foi feito, mas não descreve automaticamente o estado atual.

## 1. Resumo executivo

O projeto não precisa ser reconstruído. O frontend, o fluxo de catálogo/checkout, as APIs de pedidos e administração, a persistência transacional e os snapshots de opcionais já possuem implementação no repositório. A produção Vercel está publicada e o deployment auditado está READY.

**Bloqueio prioritário:** o projeto Supabase `turquia-lanches` foi retornado como `INACTIVE` na consulta de 11/12/2026. Enquanto o banco não estiver ativo e revalidado, não se pode declarar a integração funcional nem liberar pedidos comerciais.

| Área | Estado em 11/12/2026 | Interpretação |
|---|---|---|
| GitHub / `main` | Acessível; commit `164f671` | Código e documentação disponíveis |
| Vercel | Production deployment `READY` | Publicação estática/serverless disponível; não prova saúde do banco |
| Homepage | HTTP 200 | Smoke HTTP básico aprovado |
| `/api/health` | HTTP 200 | Endpoint atual verifica liveness, não readiness do Supabase |
| `/api/admin` sem token | HTTP 401 | Proteção básica de autenticação observada |
| Supabase | `INACTIVE` | Bloqueio P0; dados e schema não puderam ser revalidados nesta auditoria |
| PR #92 | Aberta, mergeable, com 2 findings pendentes | Não mesclar antes de resolver os findings |
| Dados comerciais | Não confirmados para publicação | Não vender preços de teste nem inventar opcionais/entrega |

## 2. O que já está implementado

Com base no código e no histórico de PRs consultados:

- Site React/Vite publicado na Vercel.
- Leitura do catálogo remoto e contingência local explicitamente provisória.
- Sacola e checkout com bloqueio quando o catálogo/preço remoto não está confirmado.
- Endpoint server-side de pedidos e RPC transacional `create_order(jsonb)`.
- Idempotência e snapshots de itens/opcionais no pedido.
- Painel administrativo `/admin` protegido por `ADMIN_TOKEN`.
- Fluxo de leitura de pedidos e operações administrativas via backend.
- Hardening versionado em migration, incluindo revogação de privilégios públicos de escrita, restrição de leitura às tabelas de catálogo, proteção de funções e search_path.
- CI e E2E já passaram em PRs anteriores, incluindo as correções GROK-03.

Esses itens representam implementação no código e evidências históricas. Precisam de smoke integrado atual após a reativação do Supabase. Não classificar como operação comercial pronta.

## 3. Plano de execução por prioridade

### P0 — Recuperar e revalidar o Supabase

**Estado:** bloqueado / primeira ação.

1. Reativar o projeto Supabase existente `turquia-lanches` (`sxpsewnfgpkppqivzvcc`), sem criar projeto substituto.
2. Confirmar que o status passou a `ACTIVE_HEALTHY`.
3. Executar inventário somente leitura: schema, tabelas, colunas, constraints, FKs, índices, funções, triggers, RLS, policies, grants, sequences e histórico de migrations.
4. Confirmar presença das oito tabelas esperadas: `categories`, `products`, `product_option_groups`, `product_options`, `delivery_zones`, `orders`, `order_items`, `order_item_options`.
5. Revalidar a migration `20261206192526_grok_audit_hardening_20261206160000` e a migration GROK-03 de snapshots.
6. Verificar se o banco preserva registros e valores históricos; não alterar nem recriar dados.
7. Revalidar advisors e default ACL do role interno `supabase_admin`. A pendência administrativa só pode ser resolvida com sessão e privilégio apropriados; não tentar contornar permissões.

**Aceite P0:** projeto ativo, schema e migrations inventariados, grants/RLS/funções confirmados e diferenças entre remoto e repositório registradas. Nenhuma escrita é necessária para concluir o diagnóstico.

### P1 — Corrigir e concluir a PR #92 (Data API)

**Estado:** pendente; PR aberta e não deve ser mesclada como está.

1. Ler novamente o diff, checks e findings da PR #92 sobre exposição da Data API.
2. Corrigir a allowlist proposta: ela omite tabelas de pedidos consultadas pelo backend administrativo.
3. A configuração de exposição deve considerar as oito tabelas usadas pela aplicação: cinco tabelas de catálogo/entrega e três tabelas de pedido (`orders`, `order_items`, `order_item_options`).
4. Expor somente a RPC necessária `create_order(jsonb)`; não expor `handle_updated_at()`.
5. Manter `anon` e `authenticated` sem grants diretos nas tabelas de pedido e sem leitura pública dos pedidos. Exposição na Data API não equivale a conceder privilégios; validar separadamente schema exposure, grants e RLS.
6. Manter auto-exposure desativada.
7. Tratar o finding de default ACL do `supabase_admin` como risco residual/ação administrativa específica, sem fingir que uma alteração de allowlist o corrige.
8. Reexecutar testes e revisão independente. Só então decidir merge.

**Aceite P1:** PR sem findings pendentes relevantes, allowlist coerente com o uso real da aplicação e prova de que visitante não consegue ler ou alterar pedidos.

### P2 — Validar a integração ponta a ponta

**Estado:** aguardando P0 e P1.

1. Confirmar catálogo remoto, categorias, produtos, disponibilidade, grupos/opções e zonas.
2. Confirmar que o frontend bloqueia checkout se Supabase estiver indisponível ou catálogo/preços não forem confirmados.
3. Testar cálculo de preços no servidor, inclusive tentativa de adulterar valores enviados pelo navegador.
4. Testar seleção de opcionais, limites, snapshots e pedidos antigos sem opcionais.
5. Testar idempotência e replay sem duplicação.
6. Testar criação e leitura administrativa de pedidos, com autenticação válida.
7. Testar atualização administrativa de preço e disponibilidade, confirmando persistência no banco.
8. Testar erro/timeout de banco sem exibir falsa confirmação ao cliente.
9. Fazer smoke HTTP e E2E em Preview antes de qualquer teste de produção.
10. Pedido de teste em produção somente com autorização operacional explícita.

**Melhoria necessária:** criar readiness check separado de `/api/health`. O endpoint atual é liveness e não consulta o Supabase; HTTP 200 não comprova disponibilidade do banco.

**Aceite P2:** testes automatizados e integrados aprovados; nenhuma operação real ou dado comercial alterado sem autorização.

### P3 — Confirmar os dados comerciais e operacionais

**Estado:** depende da loja.

- Catálogo: nomes, categorias, descrições, fotos e preços oficiais.
- Opcionais: grupos, escolhas, limites e acréscimos reais; não cadastrar itens fictícios.
- Entrega: bairros/raio, taxa, pedido mínimo, endereço e regra real de validação geográfica.
- WhatsApp: confirmar o número de destino e realizar teste operacional controlado.
- Pagamento: confirmar modalidades efetivamente aceitas na entrega; não habilitar gateway online.
- Horários: preservar a decisão registrada de aceitar pedidos a qualquer hora, com confirmação posterior da loja, salvo nova decisão explícita.
- Privacidade: informar finalidade, acesso, retenção e descarte dos dados pessoais.
- Responsável pela operação: definir quem monitora pedidos e atualiza o catálogo.

Não publicar os preços históricos de teste (R$ 14,12) nem transformar dados de seed em preços oficiais. Não reescrever pedidos/snapshots históricos.

**Aceite P3:** confirmação explícita da loja e registro das fontes/data no documento de decisões.

### P4 — Consolidar documentação e rastreabilidade

**Estado:** esta atualização documental inicia a consolidação.

1. Manter este plano como fonte canônica de execução.
2. Atualizar `GUIA.md` com o estado observado e distinguir evidência histórica de estado atual.
3. Atualizar `ROADMAP.md` sem marcar fases como concluídas por mera existência de código.
4. Atualizar `TURQUIA_AI_CONTEXT.md` para handoff obrigatório de agentes.
5. Atualizar próximos passos, checklist de lançamento e registro operacional.
6. Preservar decisões comerciais confirmadas, mas separar o que é decisão histórica do que ainda exige confirmação atual da loja.
7. Em cada sessão, registrar o que foi feito, o que não foi feito, evidência, commit/PR e pendências.

**Aceite P4:** documentos sem status contraditórios na seção vigente; registros antigos claramente identificados como históricos.

### P5 — Lançamento controlado

**Estado:** bloqueado até P0–P4.

1. Executar `npm run check`, `npm run test:e2e`, auditoria de vazamento de demo e build.
2. Validar mobile e desktop, acessibilidade, teclado, console e overflow.
3. Validar Vercel Production, variáveis protegidas e endpoints.
4. Confirmar que os dados comerciais publicados foram aprovados pela loja.
5. Executar operação piloto com autorização da loja.
6. Confirmar pedido no banco e no painel; conferir snapshots e total.
7. Confirmar rotina de suporte, rollback e responsáveis.
8. Obter aceite formal da loja e assinar checklist.

**Aceite P5:** todos os bloqueios críticos resolvidos, evidências anexadas e aceite operacional explícito.

## 4. Dependências e ordem

```text
P0 Reativar e auditar Supabase
  └─ P1 Corrigir PR #92 / Data API
       └─ P2 Testes integrados app + banco
            ├─ P3 Confirmar dados e operação com a loja
            └─ P4 Consolidar evidências/documentação
                 └─ P5 Piloto e lançamento controlado
```

P3 pode avançar em paralelo como coleta de confirmação comercial, mas não autoriza publicação enquanto P0–P2 estiverem bloqueados.

## 5. Salvaguardas obrigatórias

- Não criar um novo projeto Supabase para substituir o existente.
- Não fazer reset, drop, truncate, migration repair ou `db push` sem diagnóstico, plano de rollback e autorização específica.
- Não executar seed antes de comprovar que não sobrescreve preços administrados.
- Não alterar preços de teste, dados comerciais ou pedidos históricos.
- Não criar pedidos reais sem autorização operacional.
- Não expor `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_TOKEN` ou outras credenciais.
- Não habilitar acesso público às tabelas de pedidos.
- Não remover RLS ou policies para “fazer funcionar”.
- Não contratar recursos pagos; objetivo permanece custo adicional zero.
- Não confundir deployment READY, health 200 ou CI verde com integração completa.
- Toda mudança técnica deve ocorrer em branch/PR, com revisão, testes e evidência.

## 6. Registro de execução

| Etapa | Estado inicial em 11/12/2026 | Evidência exigida para concluir |
|---|---|---|
| P0 Supabase | Bloqueada | Status ativo + auditoria read-only completa |
| P1 Data API / PR #92 | Pendente | Findings resolvidos + checks + revisão |
| P2 Integração | Pendente | Testes API, banco, admin, checkout e idempotência |
| P3 Dados comerciais | Aguardando loja | Confirmação documentada |
| P4 Documentação | Em atualização | Guias sincronizados e sem contradição vigente |
| P5 Lançamento | Bloqueado | Checklist assinado + piloto autorizado |

**Estado desta atualização:** somente documentação foi planejada para ser alterada nesta branch. Nenhuma alteração no Supabase, Vercel, secrets, preços, pedidos ou aplicação está autorizada por este documento.


---

## 10. Atualização de execução P0 — 12/12/2026

A auditoria read-only inicial está registrada em [AUDITORIA-SUPABASE-P0-2026-12-12.md](AUDITORIA-SUPABASE-P0-2026-12-12.md).

**Concluído nesta sessão:**
- Supabase confirmado como `ACTIVE_HEALTHY`; não foi necessária restauração.
- Oito tabelas esperadas presentes, todas com RLS habilitado.
- Contagens confirmadas: 5 categorias, 18 produtos, 3 zonas, 1 pedido, 1 item; tabelas de opcionais vazias.
- Grants efetivos: clientes podem ler somente catálogo/zonas publicados; sem acesso direto às tabelas de pedidos; sem escrita pública no catálogo.
- `create_order(jsonb)` só executável por `service_role`, SECURITY DEFINER com search_path vazio.
- Advisors sem findings warning/critical.

**Bloqueios P0 identificados:**
1. Migration ledger remoto diverge dos nomes/timestamps/arquivos versionados. Há migrations remotas sem arquivo e arquivos locais ausentes do ledger. Não executar `db push`, `migration repair`, reset ou reaplicação.
2. Default ACL de `supabase_admin` em `public` concede privilégios amplos a `anon` e `authenticated` para objetos futuros. A sessão atual `postgres` não é membro de `supabase_admin`; correção exige via administrativa autorizada.
3. Branch Supabase listada como `main` retorna `MIGRATIONS_FAILED`, embora `preview_project_status` esteja `ACTIVE_HEALTHY`; causa ainda não identificada.
4. Configuração efetiva de exposição Data API ainda precisa ser confirmada.

**Estado:** P0 em andamento, não concluído. Nenhuma escrita foi feita no banco. A próxima ação é reconciliar a sequência de migrations e investigar a branch, preservando o ledger e os dados.


## Atualização operacional — 12/12/2026

- Supabase produção confirmado `ACTIVE_HEALTHY`, PostgreSQL 17.12; 8 tabelas com RLS e dados preservados.
- PR #92 merged com allowlist correta para as oito tabelas e RPC `create_order(jsonb)`. Ainda falta o proprietário salvar os toggles no Dashboard.
- PR #94 aberta para alinhar o histórico local às oito migrations remotas; nenhum SQL foi executado. CI unitário/lint/build passou; Playwright E2E ainda em execução no último estado consultado.
- Vercel Production redeploy do commit `ce846fc` ficou READY; `/api/health` 200. Isso não prova readiness do Supabase/Data API.
- A branch Supabase `main` segue `MIGRATIONS_FAILED`; investigar após merge da reconciliação, sem reset ou rebase cego.
- O catálogo segue sem aceite comercial: preço teste e nenhum grupo/opção configurado. Não criar pedidos reais nem publicar valores sem confirmação da loja.
