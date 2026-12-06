# PLANO GROK-03 — Integração da aplicação (API, admin, confirmação, WhatsApp)

**Data:** 06/12/2026 (BRT)  
**Repositório:** `lnpott/Turquia-Marica`  
**Base:** `main` pós-merge do PR #87 (migration GROK-03 versionada)  
**Status:** PR #88 e correção complementar #90 merged; aplicação publicada e smoke tests de produção aprovados  
**Custo autorizado:** R$ 0 / US$ 0

> Este documento refina e operacionaliza o próximo passo declarado na seção 13 de `PLANO_GROK_IMPLEMENTACAO.md` e na consolidação `CONSOLIDACAO_PRS_GROK_2026-12-05.md`.  
> Merge da PR #88 autorizado pelo usuário em 06/12/2026, condicionado à CI/preview; seed, alteração de preço e pedido histórico continuam proibidos.

---

## 1. Objetivo

Completar a camada de aplicação que consome a estrutura GROK-03 já existente no banco:

- RPC `create_order(jsonb)` valida limites de seleção, rejeita duplicatas e grava snapshots em `order_item_options`.
- A aplicação em `main` ainda descarta `option_snapshots`, não mapeia os erros novos e não exibe adicionais na confirmação, no WhatsApp nem no painel admin.

Resultado esperado: pedido criado, reexibido e comunicado com **nome + preço + quantidade dos opcionais no momento da compra**, sem depender do catálogo atual.

---

## 2. Estado confirmado (não reabrir discussão)

| Item | Estado |
|---|---|
| Migration `20261205203942_grok_03_order_option_snapshots` | Aplicada no Supabase e versionada em `main` |
| Tabela `order_item_options` | Existe, RLS on, só `service_role` |
| RPC `create_order` | Devolve `option_snapshots` na criação e no replay |
| Grupos/opções comerciais | **0** — não inventar |
| Preços dos 18 produtos | R$ 14,12 de teste — não publicar como comercial |
| GROK-02 (hardening) | Migration `20261206192526` aplicada; default ACL de `supabase_admin` permanece como pendência administrativa |
| PR #84 | Continua separado e não mergeado |

Notebook de auditoria read-only:  
https://supabase.com/dashboard/project/sxpsewnfgpkppqivzvcc/explorer/notebook/01def04a-0eae-4495-8775-803de1cf979c

---

## 3. Escopo fechado

**Dentro:**
1. `api/orders.js` — mapeamento de erros novos + preservação de `option_snapshots` na resposta.
2. `api/admin.js` — incluir snapshots ao listar pedidos.
3. `src/pages/OrderConfirmedPage.jsx` — exibir adicionais por item.
4. `src/services/whatsappOrder.js` — incluir adicionais na mensagem `wa.me`.
5. Ajustes mínimos no checkout para mensagens de erro legíveis.
6. Testes unitários/integrados mínimos dos pontos acima.
7. Atualização de contexto/plano com evidências.

**Hardening aplicado em 06/12/2026:**
- Privilégios públicos de escrita/TRUNCATE removidos nas oito tabelas; sequence pública revogada.
- Policies de leitura limitadas a catálogo ativo e zonas ativas.
- EXECUTE público removido; create_order usa search_path vazio e handle_updated_at usa pg_catalog.
- Índice idx_product_option_groups_product_id criado.
- Default privileges do proprietário postgres corrigidos. O executor não tem membership em supabase_admin; o default ACL desse role permanece como pendência administrativa.

**Fora de escopo:** seed, cadastro de grupo/opção, alteração de preço/zona/pedido histórico, UI de seleção de opcionais sem dados, mudanças de secrets e custo extra.

---

## 4. Contrato de dados (fonte: RPC)

### 4.1 Erros de negócio que a API deve mapear (HTTP 400)

| Código RPC | Significado |
|---|---|
| `OPTION_SELECTION_LIMIT` | Seleção fora de min/max do grupo |
| `DUPLICATE_OPTIONS` | Mesmo optionId repetido no item |
| `INVALID_ORDER_ITEM` | Item do payload malformado |
| `INVALID_ORDER_PAYLOAD` | Payload raiz inválido |

Os demais códigos já mapeados (`PRODUCT_UNAVAILABLE`, `OPTION_UNAVAILABLE`, `INVALID_OPTIONS`, etc.) permanecem.

### 4.2 Forma recomendada da resposta de sucesso (`api/orders.js`)

Cada item deve preservar o snapshot:

```json
{
  "productId": "...",
  "name": "X-Bacon",
  "quantity": 2,
  "unitPriceCents": 1412,
  "lineCents": 3224,
  "selectedOptions": ["opt_1"],
  "optionSnapshots": [
    {
      "optionId": "opt_1",
      "optionName": "Bacon extra",
      "unitPriceCents": 200,
      "quantity": 2,
      "totalPriceCents": 400
    }
  ]
}
```

- Aceitar tanto snake_case da RPC quanto camelCase na borda HTTP; **padronizar a saída em camelCase**.
- Replay (`replay: true`, HTTP 200) deve devolver a **mesma forma**, incluindo snapshots.
- Pedidos antigos sem linhas em `order_item_options` → `optionSnapshots: []`.

### 4.3 Admin (`api/admin.js`)

No `GET`, os pedidos devem trazer itens com snapshots. Preferência:

```js
.from('orders')
.select(`
  *,
  order_items (
    *,
    order_item_options (*)
  )
`)
.order('created_at', { ascending: false })
.limit(50)
```

Normalizar para o frontend (camelCase ou snake_case consistente com o que o `AdminPage` já consome). Não alterar o contrato de PATCH nesta entrega.

---

## 5. Plano por fases

### Fase 0 — Branch e baseline
- Branch executada: `fix/grok-audit-remediation-2026-12-06` a partir da `main`.
- Confirmar que a migration GROK-03 está no tree e no histórico remoto.
- Migration de hardening aplicada no Supabase após ensaio transacional com rollback.

### Fase 1 — `api/orders.js` (prioridade máxima)
1. Incluir os 4 códigos novos em `ERRORS` / `mapRpcError` → 400 + mensagem clara.
2. Mapear `items` preservando `option_snapshots` → `optionSnapshots`.
3. Garantir parity criação × replay.
4. Manter log só com `reason` + `pgCode` (sem payload/chave).

**Aceite:** resposta 201/200 carrega snapshots; limite/duplicata retornam 400 legível.

### Fase 2 — Confirmação + WhatsApp
Arquivos:
- `src/pages/OrderConfirmedPage.jsx`
- `src/services/whatsappOrder.js`

1. Em cada item, listar adicionais abaixo do nome do produto (nome + qtd + valor do snapshot).
2. Fallback seguro quando `optionSnapshots` estiver vazio/ausente (pedido legado).
3. Mensagem WhatsApp no formato:

```
• 2x X-Bacon
  + 1x Bacon extra
  + 1x Cheddar
```

Usar **sempre** o snapshot (não o catálogo atual). Manter retorno `null` se faltar `orderNumber` ou totais do servidor.

**Aceite:** tela e `wa.me` mostram adicionais quando existirem.

### Fase 3 — `api/admin.js` + `AdminPage` (se necessário)
1. Nested select de `order_item_options`.
2. Exibir no card do pedido a lista de itens com adicionais (texto compacto basta).
3. Não expandir UI de status/preço além do necessário para leitura.

**Aceite:** painel lista pedidos com snapshots visíveis.

### Fase 4 — Checkout (mínimo)
- Payload já envia `optionIds` — manter.
- Propagar mensagens 400 dos novos códigos para a UI (`data.message`).
- Não construir seletor de opcional sem grupos cadastrados.

### Fase 5 — Testes mínimos obrigatórios
1. Unit: normalização de item com e sem `option_snapshots`.
2. Unit: `mapRpcError` para os 4 códigos novos.
3. Unit: `buildOrderWhatsAppUrl` com itens que têm snapshots (snapshot da string).
4. (Recomendado) integração local com mock da RPC ou chamada em transação revertida — **sem pedido real em produção**.

### Fase 6 — Documentação e PR
1. Atualizar `TURQUIA_AI_CONTEXT.md` e este plano com evidências (commit, arquivos, testes).
2. PR de título sugerido:
   `feat(grok-03): integrar snapshots de opcionais na API, admin, confirmação e WhatsApp`
3. Body da PR deve citar este arquivo, o notebook Supabase e a lista de aceite das fases.
4. Merge só com autorização explícita após preview + revisão humana.

---

## 6. Ordem de execução recomendada

```
1. api/orders.js          (erros + snapshots)
2. whatsappOrder.js       (mensagem)
3. OrderConfirmedPage     (UI)
4. api/admin.js (+ UI)    (leitura operacional)
5. Checkout messages      (UX de erro)
6. Testes + docs + PR
```

Motivo: a API é o contrato; confirmação/WhatsApp dependem dela; admin é leitura; testes fecham o ciclo.

---

## 7. Critérios de aceite do lote

- [ ] `POST /api/orders` devolve `optionSnapshots` na criação e no replay.
- [ ] Erros `OPTION_SELECTION_LIMIT`, `DUPLICATE_OPTIONS`, `INVALID_ORDER_ITEM`, `INVALID_ORDER_PAYLOAD` → HTTP 400 com mensagem de negócio.
- [ ] `GET /api/admin` inclui snapshots nos itens do pedido.
- [ ] Página de confirmação lista adicionais por item quando existirem.
- [ ] Link WhatsApp inclui adicionais com nome do snapshot.
- [ ] Pedido legado (sem snapshot) continua renderizando sem quebrar.
- [ ] Nenhum seed, preço comercial, pedido real ou hardening aplicado.
- [ ] CI quality verde; evidências registradas neste doc / contexto.

---

## 8. Riscos e mitigação

| Risco | Mitigação |
|---|---|
| RPC devolve snake_case e UI espera camelCase | Normalizar na borda da API |
| Pedido histórico sem `order_item_options` | `optionSnapshots: []` e UI tolerante |
| Teste acidental cria pedido real | Só mock ou transação com rollback; proibir produção |
| Tentação de cadastrar opcional fictício | Escopo proíbe; zero grupos comerciais |
| Misturar hardening (#84) nesta PR | Escopo proíbe; GROK-02 permanece adiado |

---

## 9. Fora desta entrega (próximos lotes)

- GROK-02 hardening (quando houver decisão de custo/staging).
- Cadastro real de grupos/opções e UI de seleção no cardápio.
- Governança de preço (GROK-04).
- Reconciliação integral do histórico antigo de migrations.

---

## 10. Registro

- Plano redigido em 05/12/2026 após leitura de: PR #87, consolidação, migration GROK-03, `api/orders.js`, `api/admin.js`, `OrderConfirmedPage.jsx`, `whatsappOrder.js`, `CheckoutPage.jsx`.
- Nenhuma alteração de runtime foi feita neste commit de documentação.
- Próximo passo operacional: abrir `feat/grok-03-app-integration` e executar Fase 1.


## 11. Execução e evidências — 06/12/2026

- PR: [#88](https://github.com/lnpott/Turquia-Marica/pull/88).
- API: optionSnapshots normalizado na criação/replay; quatro erros novos retornam HTTP 400.
- Admin: nested select de order_item_options e exibição dos snapshots.
- Confirmação e WhatsApp: adicionais exibidos a partir do snapshot imutável; pedidos legados continuam com lista vazia.
- Testes: CI #248 executou npm ci, npm run check e npm run test:e2e com sucesso. Runs posteriores foram cancelados pela concorrência após novos commits de documentação/migration; nenhum código runtime mudou depois do commit testado.
- Supabase: migration 20261206192526_grok_audit_hardening_20261206160000 aplicada.
- Verificação: anon e authenticated sem INSERT/UPDATE/DELETE/TRUNCATE nas oito tabelas; sem SELECT direto em orders/order_items/order_item_options; SELECT somente em catálogo e zonas.
- Funções: create_order com search_path vazio; handle_updated_at com search_path=pg_catalog; EXECUTE negado a anon/authenticated e permitido a service_role.
- Policies: catálogo publicado e zonas ativas.
- Performance: índice da FK criado; advisor não aponta FK sem índice. Índices unused permanecem como INFO e não foram removidos.
- Dados: contagens preservadas (5 categorias, 18 produtos, 3 zonas, 1 pedido, 1 item, 0 grupos/opções/snapshots).
- Vercel Preview: build READY; /api/health HTTP 200; /api/admin sem token HTTP 401 esperado.
- Pendências: default ACL do role supabase_admin; branch Supabase main continua MIGRATIONS_FAILED apesar do projeto principal ACTIVE_HEALTHY.


### Fechamento da entrega — 06/12/2026
- PR #88 merged por squash em commit `fe6611dbc5613cd54637d7eac7ba8c8e6a563e0e`.
- Vercel Production READY para esse commit.
- `/api/health` HTTP 200; `/api/admin` sem token HTTP 401 esperado.
- CI final #253 passou em `npm run check` e `npm run test:e2e`.


## 12. Correção complementar pós-merge — PR #89 / PR #90 (06/12/2026)

A revisão da PR #89 identificou que a RPC inclui `unit_price_cents`, mas não `total_price_cents` no JSON de snapshots da criação inicial. O total é persistido corretamente em `order_item_options` e aparece no replay. A API agora deriva o total da multiplicação de preço unitário em centavos por quantidade quando o campo não vem na resposta inicial, mantendo prioridade para um total explícito.

- Branch: `fix/grok-option-snapshot-totals-2026-12-06`, criada a partir da `main`.
- Arquivos: `api/orders.js` e `tests/grok-03-order-snapshots.test.js`.
- Sem migration, sem escrita no banco e sem pedido de teste.
- PR #89 é duplicada da #88, pois reutiliza a branch já integrada e apresenta histórico divergente; não mesclar.
- PR #90 merged por squash em `8c08795d45f9f2c0b651de4ed146b8d63d35708a`.
- CI #260 e #261 aprovados; Codex review sem findings.
- Preview e Production Vercel READY; `/api/health` 200 e `/api/admin` sem token 401.
- PR #89 fechada como duplicada/superseded.


### Fechamento da correção complementar
O total ausente do snapshot inicial agora é derivado na API com validação de inteiros seguros. A correção foi integrada pela PR #90 e publicada em produção no commit `8c08795`. Nenhuma migration ou escrita no banco foi necessária.
