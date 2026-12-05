# Próximos passos operacionais — Turquia Lanches

> Atualizado em **29/11/2026** após aplicação dos valores fictícios de teste.
> Preços e roteiro de validação: `documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md`.

## Status atual

| Tema | Situação |
|---|---|
| Código fases 2–8 | Implementado e em produção |
| SPA `/admin` | Disponível; edição de preço precisa de validação operacional |
| Sanitização env (`cleanEnv`) | OK (PR #63) |
| `POST /api/orders` | Grava pedidos |
| RPC `create_order` | Funcional em produção |
| Fonte de preço | Supabase (`products.price_cents`) |
| Escrita de preço | Painel `/admin` → PATCH → Supabase |
| Valores de teste | **18 produtos ativos em R$ 14,12**, valor fictício |
| Preços comerciais oficiais | Ainda aguardando definição da loja |
| `ADMIN_TOKEN` | Mantido como configurado, fora do escopo |

## Etapa atual — validar edição e propagação dos preços

1. Acessar [https://turquia-marica.vercel.app/admin](https://turquia-marica.vercel.app/admin).
2. Editar o preço de um produto para outro valor temporário e salvar.
3. Confirmar que o painel mostra o valor salvo.
4. Atualizar o cardápio e conferir que o produto reflete o valor do Supabase.
5. Adicionar o produto à sacola e conferir subtotal e total.
6. Depois do teste, a loja deverá fornecer os preços definitivos dos 18 produtos.
7. Aplicar os valores definitivos pelo painel `/admin` e conferir `products.price_cents`.

O valor R$ 14,12 foi aplicado somente para teste técnico. Não deve ser divulgado nem tratado como preço comercial. A Tábua Mista também está temporariamente em R$ 14,12.

## Demais pendências

### 1. Idempotência

Repetir POST com a mesma `idempotencyKey` e confirmar resposta de replay sem duplicar pedido.

### 2. Comercial restante

| Item | Ação |
|---|---|
| Fotos | Preencher `image_url` |
| Opcionais | Definir nomes e preços antes de cadastrar |
| Zonas/taxas | Conferir `delivery_zones` |
| Treino operador | Painel + WhatsApp |

### 3. Lançamento

Assinar `CHECKLIST-LANCAMENTO.md` após preços comerciais definitivos, validações e treinamento operacional.

## Critério de pronto para operação real

- [x] `/admin` implementado
- [x] Sanitização de env e pedidos gravando
- [x] Fonte única de preços no Supabase
- [x] Valores fictícios de teste aplicados aos 18 produtos
- [ ] Edição de preço validada pelo `/admin`
- [ ] Cardápio e sacola conferidos após edição
- [ ] Preços comerciais definitivos aplicados
- [ ] Idempotência validada com retry
- [ ] Checklist assinado
- [ ] Operador treinado

**Nota:** `ADMIN_TOKEN` permanece inalterado, por decisão explícita.

## Referências

- `documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md` — inventário e validação de preços
- `ROADMAP.md`
- `GUIA.md`
- `documentacao/CHECKLIST-LANCAMENTO.md`
- `documentacao/OPERACAO-ADMIN.md`


## Auditoria técnica — 04/12/2026

Registro completo: `documentacao/AUDITORIA-2026-12-04.md`.

### Estado verificado
- `main` em `b8704cb54c6e927d696db00cd2868cd29293a306`.
- Quality e Pages build do commit atual concluídos com sucesso.
- PR #72 integrada.
- PR #66 continua aberta em draft.
- PR #69 e #71 foram fechadas sem merge (`merged_at = null`); não considerar suas alterações integradas.
- A migration `20261128120000_align_products_menu_seed.sql` contém `price_cents = EXCLUDED.price_cents` no upsert, risco de sobrescrita de preços existentes.

### Limitação de auditoria remota
Em 04/12, a consulta SQL read-only ao Supabase falhou com `Database is possibly not accessible at the moment`. O estado de grants, RLS, policies, funções, índices, advisors, catálogo e histórico de migrations não foi reconfirmado. O baseline de 29/11 é histórico, não certificação atual.

### Próximas ações obrigatórias
1. Recuperar consulta read-only do Supabase e reconfirmar o baseline.
2. Corrigir seed para preservar `products.price_cents` em conflitos.
3. Testar PATCH administrativo autenticado como único caminho de edição.
4. Reabrir/substituir a correção de integridade de pedidos, pois #69 foi fechada sem merge.
5. Reconciliar #66 e validar grants/RLS em staging antes de qualquer migration em produção.
6. Completar testes de integração e auditoria pós-deploy.

Nenhuma alteração no banco, nos preços, em pedidos, em segredos ou em produção foi realizada nesta auditoria.


## Atualização operacional — 04/12/2026

**Esta seção prevalece sobre o status operacional de 29/11 enquanto o Supabase estiver INACTIVE.**

- GitHub `main`: `b8704cb54c6e927d696db00cd2868cd29293a306`, PR #72 integrada.
- Quality da main: sucesso (run #197), incluindo lint, testes, build e E2E Chromium.
- PR #73: documentação da auditoria aberta; Quality run #198 passou.
- PR #66: aberta em draft, 10 commits à frente e 22 atrás da main atual; `npm run check` passou, mas E2E falhou em duas asserções de contagem de preços (42 testes passaram). Não integrar antes de atualizar a base e corrigir os testes.
- Vercel: deployment de produção do commit #72 em `READY`; homepage pública respondeu HTTP 200. Isso não certifica catálogo, admin ou pedidos.
- Supabase `turquia-lanches`: status `INACTIVE`; consultas de tabelas/migrations e advisors indisponíveis. O último inventário de 29/11 é histórico e não deve ser tratado como estado atual confirmado.
- Variáveis principais estão cadastradas nos três ambientes da Vercel; valores secretos não foram lidos. A presença das variáveis não compensa a indisponibilidade do Supabase.
- Node runtime: `package.json` declara 22.x; configuração do projeto Vercel informa 24.x. Alinhar antes de padronizar o ambiente.

### Bloqueio atual

Não executar pedidos reais, seed, migration, `db push` ou `migration repair` enquanto o Supabase estiver inacessível e o histórico remoto não puder ser conferido. Confirmar primeiro se a inatividade é intencional e obter autorização para eventual restauração.

### Próxima sequência

1. Confirmar/restaurar o Supabase com autorização.
2. Refazer auditoria read-only de banco e reconciliar migrations.
3. Atualizar PR #66 sobre a main atual e concluir E2E.
4. Corrigir seed nos dois arquivos (`20261128120000_align_products_menu_seed.sql` e `apply_remote_full.sql`) e validar bloqueio do checkout em catálogo provisório.
5. Testar admin, idempotência e pedido em ambiente controlado.
6. Atualizar README/GUIA e resolver inconsistências de histórico do ADMIN_TOKEN e runtime Node.

Nenhuma ação de restauração, alteração de segredo, escrita no banco ou pedido real foi realizada.


## Verificação adicional — Vercel e health check (04/12/2026)

- Preview atual da auditoria: `READY`, deployment `dpl_7rRtGt2TGhMA4Gs6f6kKtAp3gfU7`, commit `10db41260a5305374954725297aae63b88642f15`.
- Produção: `READY`, deployment `dpl_AJYom439VEMbMmpgfSyXooiYUq9g`, branch `main`, commit `b8704cb54c6e927d696db00cd2868cd29293a306`.
- Homepage produção e preview: HTTP 200.
- `/api/health` em ambos os ambientes também devolve HTTP 200, mas o corpo é HTML da SPA. Não existe `api/health.js` nem `api/health/index.js` na main e o rewrite genérico de `vercel.json` captura a rota. Portanto, health check funcional **não implementado/não validado**.
- Runtime errors agregados na Vercel: nenhum nos últimos sete dias.
- Variáveis principais estão cadastradas nos três ambientes; valores secretos não foram lidos.
- Quality run #199 da PR #73: sucesso. Preview Vercel do head atual: READY.
- Node: Vercel 24.x versus `package.json` 22.x, pendente de alinhamento.

### Próximas ações adicionais

1. Criar uma rota de health check real, sem revelar detalhes sensíveis, com JSON e status apropriados. Separar liveness de readiness: readiness só deve confirmar dependências como Supabase quando realmente consultadas.
2. Adicionar teste automatizado que garanta que `/api/health` não seja reescrito para a SPA e valide content-type/body.
3. Alinhar Node runtime entre Vercel, package.json e CI após validar dependências.

A verificação HTTP 200 da SPA não deve ser usada como prova de funcionamento da API.


## Atualização operacional pós-merge — 04/12/2026 (BRT)

Esta seção prevalece sobre as atualizações anteriores desta página.

### Estado confirmado
- GitHub main no merge commit da PR #73: `58ccada38fa01996cd1dd94dba80c7dbcd23c51b`.
- PR #73 integrada. Quality run #203 (`47460655983`) passou, incluindo `npm ci`, `npm run check`, Chromium e E2E.
- PR #66 continua aberta em draft e `mergeable=false`; não integrada. As correções candidatas de seed e checkout ainda não estão na main.
- Vercel produção: deployment `dpl_Bk78CbjzRag7stjnmw4FUybChdNM`, `READY`, branch `main`, commit do merge #73.
- Build Vercel concluiu. `package.json` exige Node 22.x e o log confirma que essa versão prevalece sobre o setting 24.x do projeto. Há warning de chunk size.
- Runtime logs de produção consultados nos últimos 50 minutos não retornaram erros/fatais. Isso não é auditoria histórica de sete dias.
- Variáveis principais presentes em Production, Preview e Development sem leitura de valores. Google Maps/Places presentes em Production e Preview; comentários identificam chaves como demonstração. Verificar restrições, quota e billing antes do lançamento.

### Supabase: bloqueio atualizado
- A consulta intermediária retornou `COMING_UP`; a consulta seguinte voltou a `ACTIVE_HEALTHY` e permitiu a auditoria read-only registrada abaixo.
- `list_tables` falhou. Checks de segurança, performance e health estão indisponíveis enquanto o projeto não está ativo.
- `list_migrations` retornou vazio durante `COMING_UP`; não interpretar isso como histórico remoto vazio.
- Schema, dados, preços, pedidos, RLS, policies, grants, RPC, índices e histórico de migrations continuam não verificados.
- Não restaurar, aplicar SQL, migration, seed, `db push`, `migration repair` nem criar pedidos enquanto não houver acesso estável e reconciliação read-only.

### Riscos de código confirmados
1. `price_cents = EXCLUDED.price_cents` permanece na migration `20261128120000_align_products_menu_seed.sql` e no script `supabase/scripts/apply_remote_full.sql`. Não reaplicar seed: pode sobrescrever preço administrativo.
2. `useCatalog.js` pode usar menu local provisório a R$ 29,90 quando o catálogo remoto falha, expira ou vem vazio.
3. `CheckoutPage.jsx` não bloqueia explicitamente o indicador `provisional`; o estado local pode continuar `ready`. Checkout deve ser bloqueado até confirmação de catálogo/preços remotos.
4. `/api/health` não tem handler JSON; `vercel.json` possui rewrite genérico para a SPA. HTTP 200 da SPA não é health check.
5. Configuração Node Vercel 24.x é sobreposta por `engines.node=22.x`; build efetivo está usando 22.x.

### Próximas ações, nesta ordem
1. Aguardar/confirmar estado `ACTIVE_HEALTHY` do Supabase.
2. Fazer auditoria read-only do banco e reconciliar histórico remoto antes de qualquer escrita.
3. Atualizar PR #66 sobre a main atual, corrigir seed em todos os caminhos, bloquear checkout provisório e corrigir testes E2E sem enfraquecê-los.
4. Implementar health check JSON real com teste automatizado.
5. Validar configuração e chaves Google Maps/Places de produção.
6. Só depois, validar admin, idempotência e pedidos em ambiente controlado; pedido real exige autorização operacional.

Nenhuma alteração em banco, preço, pedido, segredo, variável Vercel ou código funcional foi executada nesta atualização.


## Atualização de auditoria do banco — 04/12/2026 (BRT)

O Supabase voltou a `ACTIVE_HEALTHY`. Foram executadas consultas read-only; nenhuma escrita ou alteração de schema/dados ocorreu.

### Dados atuais observados
- 7 tabelas públicas, todas com RLS habilitado.
- 5 categorias; 18 produtos ativos; todos com `price_cents=1412` (R$ 14,12, valor fictício); 0 grupos/opções; 3 zonas ativas; 1 pedido pendente e 1 item. Nenhum dado pessoal do pedido foi consultado.

### Bloqueio crítico de segurança
- anon e authenticated possuem SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER nas sete tabelas públicas. TRUNCATE ignora RLS e permite truncar tabelas. Não liberar operação pública até corrigir.
- Default privileges para postgres e supabase_admin também estão amplos; sequence orders_order_number_seq concede USAGE/SELECT/UPDATE a anon/authenticated.
- Policies SELECT: categories/products/product_option_groups/product_options com USING true; delivery_zones com active=true. orders/order_items sem policies.
- create_order(jsonb) está SECURITY DEFINER, owner postgres, search_path=public, EXECUTE somente service_role. handle_updated_at() segue com search_path mutável e EXECUTE público.

### Drift e advisors
- Migrations remotas: 20261121205545, 20261121211412, 20261122220703, 20261122220715 e 20261128055419.
- Migrations locais: 20261121205545, 20261121211412, 20261122214600, 20261123024500 e 20261128120000.
- Há divergência de versões/nome, migration de fix search_path só no remoto e migration de seed só no local. Não executar db push/repair/seed até reconciliar.
- Advisors: 1 warning search_path, 2 info RLS sem policy, 2 FKs sem índice e 6 índices unused.
- PR #66 propõe hardening, mas continua draft, stale e mergeable=false. Revisar default privileges para incluir supabase_admin, além de postgres.

### Próxima sequência
1. Corrigir e validar grants públicos, em especial TRUNCATE, e default privileges para roles criadores efetivos.
2. Corrigir policies para expor somente registros ativos e revisar a ausência de policies de pedidos.
3. Fixar search_path de handle_updated_at e retirar EXECUTE público.
4. Reconciliar migrations locais/remotas, sem reaplicar histórico.
5. Corrigir seed para preservar preços e bloquear checkout com catálogo provisório.
6. Testar tudo em staging antes de DDL em produção.

Nenhuma escrita foi realizada nesta auditoria.


### Complemento de segurança confirmado — 04/12/2026 (BRT)
- Schema public: anon/authenticated têm USAGE e não têm CREATE.
- Privilégio TRUNCATE foi confirmado como efetivo para ambos os papéis nas sete tabelas públicas. RLS não protege TRUNCATE. Não foi realizado teste destrutivo.
- As sete tabelas são de propriedade de postgres; default privileges amplos também aparecem para postgres e supabase_admin. A proposta da PR #66 cobre defaults de postgres, mas não supabase_admin.
- Sequence orders_order_number_seq também permite USAGE/SELECT/UPDATE aos papéis públicos.
- 4 categorias ativas e 1 em construção; 18 produtos ativos, 9 com image_url. Não tratar a policy USING(true) como filtro de status.
- apply_remote_full.sql recria handle_updated_at sem SET search_path; executar esse script pode reintroduzir o finding.

Prioridade máxima: preparar migration revisada para retirar TRUNCATE e demais grants públicos indevidos, corrigir default privileges de roles criadores, validar políticas e testar em staging antes de qualquer aplicação.
