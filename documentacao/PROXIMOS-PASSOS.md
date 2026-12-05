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
