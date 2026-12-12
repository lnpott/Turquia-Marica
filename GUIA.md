# GUIA — estado atual e direção aprovada

> Este documento separa o que está implementado em `main` do que é apenas planejado.
> Base da revisão: `main` em `53bdc06` (22/11/2026, pós #47–#50).
> Não marcar fase do roadmap como concluída só porque a rota existe.

> **Atualização operacional de 04/12/2026 (BRT):** o baseline acima é histórico. A main atual está no merge da PR #73 (`58ccada38fa01996cd1dd94dba80c7dbcd23c51b`), Quality #203 passou e a Vercel publicou deployment READY. A consulta intermediária retornou `COMING_UP`; a consulta seguinte voltou a `ACTIVE_HEALTHY` e permitiu auditoria read-only (seção 8). A migration e o script de seed continuam com risco de sobrescrever preços; o checkout não bloqueia explicitamente o catálogo provisório; `/api/health` não possui handler JSON. Consulte `TURQUIA_AI_CONTEXT.md` e `documentacao/AUDITORIA-2026-12-05.md` para o estado read-only mais recente.

> **Atualização GROK-00/01 de 05/12/2026 (BRT):** auditoria read-only atualizada em `documentacao/AUDITORIA-2026-12-05.md`. Supabase ACTIVE_HEALTHY, mas grants/TRUNCATE, policies permissivas, default ACLs e search_path continuam críticos. GROK-00/01 concluídos; hardening bloqueado até staging e autorização.

## 1. Produto e objetivo

A Turquia Lanches possui um site institucional e uma vitrine de cardápio. A direção aprovada é evoluir esse produto para uma plataforma própria que reúna:

- portfólio institucional completo;
- catálogo comercial ativo;
- preços e opcionais oficiais;
- sacola e finalização de pedidos;
- persistência de catálogo, preços e pedidos no Supabase;
- encaminhamento opcional do pedido pelo WhatsApp após sua gravação.

**Decisão arquitetural permanente:** Supabase é parte obrigatória da solução. Não existe alternativa de produção baseada apenas em `localStorage`, link de WhatsApp ou dados estáticos para armazenar pedidos.

## 2. Estado confirmado em `main`

### Stack e execução

- React 18 e React DOM 18.
- React Router DOM 7.
- Vite 8.
- Tailwind CSS 3.
- Node.js `22.x` em `package.json` (`engines`) e `.nvmrc`.
- Supabase PostgreSQL (projeto dedicado `turquia-lanches`, ref `sxpsewnfgpkppqivzvcc`, região `sa-east-1`). Estado mais recente consultado em 04/12/2026: `ACTIVE_HEALTHY`; a auditoria read-only reconfirmou schema e dados e encontrou grants públicos excessivos, inclusive `TRUNCATE`. Ver atualização pós-merge.
- Vercel para hospedagem, funções server-side e variáveis de ambiente (projeto `turquia-marica`).
- Vitest para testes unitários.
- Playwright para testes E2E.
- axe-core/Playwright para verificações de acessibilidade.

Scripts confirmados em `package.json`:

```bash
npm run dev
npm run lint
npm run test
npm run build
npm run check
npm run test:e2e
npm run test:e2e:demo
npm run audit:demo-leak
```

`npm run check` executa lint, testes Vitest e build. O workflow `.github/workflows/quality.yml` também executa E2E no Chromium.

### Banco de dados e infraestrutura Supabase

- Projeto Supabase dedicado: `turquia-lanches` (ref `sxpsewnfgpkppqivzvcc`), região `sa-east-1`, PostgreSQL 17.12. O status atual consultado é `ACTIVE_HEALTHY`. A estrutura remota foi lida, mas apresenta findings críticos de grants/RLS e drift de migrations; ver atualização pós-merge.
- Migrations versionadas no repositório: `20261121205545_init_schema.sql`, `20261121211412_delivery_zones_and_triggers.sql`, `20261122214600_create_order_rpc.sql`, `20261123024500_create_order_grants.sql` e `20261128120000_align_products_menu_seed.sql`. Isso é inventário local, não prova de aplicação remota.
- O estado remoto foi consultado em 04/12; RLS está habilitado nas sete tabelas, mas anon/authenticated têm grants excessivos, inclusive TRUNCATE. O histórico de migrations diverge dos arquivos locais.
- Variáveis de ambiente configuradas no projeto Vercel (`turquia-marica`) nos ambientes Production, Preview e Development:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`
  - `SUPABASE_SERVICE_ROLE_KEY` (segredo restrito do servidor)

### Aplicação e rotas

Confirmado em `src/App.jsx`:

- `/` — Home institucional.
- `/cardapio` redireciona para `/#cardapio`.
- `/localizacao` redireciona para `/#localizacao`.
- `/sacola` — `CartPage`.
- `/checkout` — `CheckoutPage`.
- `/pedido/confirmado` — `OrderConfirmedPage`.
- `/admin` — `AdminPage`.
- `/visual-qa-demo` só com `VITE_VISUAL_QA_DEMO=true`.

Essas rotas existem. Isso não significa catálogo oficial nem pedido aceito pela loja.

### Cardápio

- `useCatalog` consulta categorias, produtos e zonas no Supabase; produtos remotos podem usar imagem local pelo mesmo ID quando `image_url` estiver vazio.
- Se a consulta falha, expira ou retorna zero produtos, a vitrine usa `src/data/menu.js` como contingência com `priceProvisional: true` e preço provisório de R$ 29,90. Esse preço não é comercial nem deve autorizar checkout.
- A migration e o script de aplicação remota ainda contêm upsert que atualiza `price_cents` com `EXCLUDED.price_cents`; não reaplicar seed antes de corrigir e testar a preservação de preços administrativos.

### Sacola e checkout (código presente, aceite aberto)

- `CartContext` guarda só `productId`, quantidade e `optionIds` em `localStorage`. Não guarda preço.
- A sacola e o checkout recalculam com `quoteCart` a partir do catálogo atual. Item que sumiu fica marcado e bloqueia o envio.
- Checkout só lista zonas ativas vindas do banco. Sem zona, não há taxa e o botão não envia. Não existe mais fallback de R$ 5,00 no cliente.
- Não há retirada. Não há janela de horário configurada: o texto do checkout diz isso. O horário publicado não bloqueia o pedido (D7 continua aberto).

### Backend e integrações

- `api/reviews.js` — avaliações Google Places.
- `src/lib/supabase.js` + `src/services/catalog.js` — leitura anon de categorias, produtos e zonas.
- `POST /api/orders` valida o body antes da RPC, chama `create_order` e devolve `reason` estável em falha (`RPC_PERMISSION_DENIED`, `RPC_NOT_FOUND`, `INVALID_SERVICE_KEY`, códigos de negócio).
- A mesma `idempotency_key` devolve o pedido já gravado em vez de duplicar.
- Em produção (22/11/2026) a gravação ainda falhava com 500 genérico; ver §3.1.
- Confirmação (`OrderConfirmedPage`) afirma só “pedido gravado”; não afirma aceite da loja nem pagamento. WhatsApp é opcional e não muda status.
- `api/admin.js` exige `ADMIN_TOKEN` no servidor (#50). Bearer errado → 401. Só depois usa service role. Processo em `documentacao/OPERACAO-ADMIN.md`.

### Contato conhecido no código

A fonte atual é `src/data/contact.js` e, no WhatsApp do pedido, a mesma constante em `whatsappOrder.js`:

- Endereço publicado: R. Canarinhos, 663 - Parque Nanci, Maricá - RJ, 24914-160.
- Horário publicado: terça a domingo, 17h às 00h; segunda fechado.
- WhatsApp publicado: `https://wa.me/5521964699374`.
- Instagram: `@turquialanches`.
- Telefone convencional: indisponível.

Esses dados foram lidos no código. Não foram reconfirmados com a loja nesta auditoria. Horário publicado não é janela de pedido.

## 3. Estado em 22/11/2026 (`53bdc06`)

Merges relevantes no mesmo dia: #47 (fases 2–5 técnicas), #48 (fases 6–8 em código/docs), #49 (cardápio provisório de volta), #50 (auth do admin).

| Tema | Realidade no código | Aceite de loja |
|---|---|---|
| Catálogo | Supabase se houver foto; senão `menu.js` provisório | **Não** — preços oficiais e fotos reais pendentes (D1) |
| Sacola | IDs + `quoteCart`; sem preço confiado no storage | Técnico ok; depende de catálogo real |
| Checkout | Só entrega; zona do banco; sem taxa inventada no cliente | **Parcial** — D3/D4/D7 |
| Pedido | RPC `create_order` + idempotência no código | **Bloqueado** até migration/grants e service role corretos no remoto |
| WhatsApp | Após persistência; texto não marca enviado/aceito/pago | Canal a confirmar (D5) |
| Admin | `/admin` + `ADMIN_TOKEN` server-side | Processo existe em doc; treino da loja pendente |
| Lançamento | Checklist em `documentacao/CHECKLIST-LANCAMENTO.md` | **Não assinado** |

O que ainda impede “pronto para operação real”:

1. Aplicar `create_order` + grants no Supabase de produção e validar um pedido de ponta a ponta.
2. Publicar preços e fotos reais (sair do seed/provisório R$ 29,90).
3. Confirmar zonas, WhatsApp operacional e regras de pagamento/horário com a loja.
4. Preencher e assinar o checklist de lançamento.

## 3.1 Teste de gravação (22/11/2026 ~23:30 -03)

`POST https://turquia-marica.vercel.app/api/orders` com payload válido (zona `zone-1`, produto `combo-1`) retornou **HTTP 500** genérico `ORDER_REJECTED` em todos os cenários (válido, zona inválida, sacola vazia). Não era `503 SUPABASE_NOT_CONFIGURED`: URL e alguma service key existem no servidor.

Leitura REST com `anon` continua OK (categorias, 9 produtos seed, 3 zonas). A função `create_order` existe; chamada direta com `anon` responde `permission denied` (esperado).

Interpretação: falha na execução da RPC com a chave do servidor (service role incorreta, sem `EXECUTE`, ou erro não mapeado). O handler foi endurecido para validar o body antes da RPC e devolver `reason` estável (`RPC_PERMISSION_DENIED`, `RPC_NOT_FOUND`, `INVALID_SERVICE_KEY`, etc.). Migration `20261123024500_create_order_grants.sql` reafirma `GRANT EXECUTE` à `service_role` e `NOTIFY pgrst, 'reload schema'`.

**Ainda necessário em produção:** aplicar essa migration no Supabase, conferir `SUPABASE_SERVICE_ROLE_KEY` na Vercel e repetir o POST até obter `201` com `orderNumber`.

## 4. Arquitetura aprovada para o produto futuro

### Supabase

Fonte persistente para:
- categorias;
- produtos;
- preços;
- disponibilidade;
- opcionais e seus acréscimos;
- pedidos;
- itens e opcionais congelados no momento da compra.

### Frontend

React continua responsável pela experiência de navegação:
- consultar catálogo publicado;
- exibir preço e disponibilidade;
- manter sacola temporária no navegador;
- coletar dados necessários para o pedido;
- apresentar confirmação somente após resposta persistida do servidor.

O navegador não define o preço final.

### Servidor

A Vercel recebe a solicitação de pedido e valida:
- método e formato;
- campos obrigatórios;
- quantidade e IDs;
- disponibilidade atual;
- preço atual no banco;
- opcionais válidos;
- regras de entrega/retirada;
- idempotência e duplicidade.

A gravação de pedido, itens e opcionais deve ser atômica, preferencialmente por função transacional PostgreSQL/RPC no Supabase. Não gravar cabeçalho e itens em chamadas independentes sem transação.

### WhatsApp

Depois da confirmação de persistência:
- apresentar número/referência e resumo do pedido;
- oferecer botão para abrir WhatsApp com mensagem estruturada;
- não marcar pedido como enviado, aceito ou pago apenas porque o navegador abriu o WhatsApp;
- preservar o pedido no Supabase mesmo se o cliente fechar a página ou não enviar a mensagem.

## 5. Segurança e privacidade

- `SUPABASE_URL` e chave pública/anon podem ser usadas no frontend, com RLS corretamente configurado.
- `SUPABASE_SERVICE_ROLE_KEY` é segredo exclusivo do servidor.
- Nunca usar prefixo `VITE_` em service role, tokens ou segredos.
- Visitantes só podem ler dados publicados conforme políticas RLS.
- Visitantes não podem listar, ler, alterar ou apagar pedidos de outros clientes.
- Criação de pedidos ocorre por endpoint server-side; não liberar INSERT público irrestrito em `orders`.
- Validar e limitar payload, quantidades, texto e frequência.
- Não armazenar dados de cartão.
- Definir aviso de privacidade, finalidade, retenção e acesso aos dados pessoais antes do lançamento.

## 6. Regras de governança

1. `main` é a referência inicial desta revisão.
2. Criar branch nova a partir do `main` atualizado para cada lote.
3. Uma fase por PR, com escopo explícito.
4. Não implementar preço, entrega, pagamento ou prazo por suposição.
5. Atualizar este guia quando o estado real do código mudar.
6. Atualizar o roadmap somente com evidência de implementação e validação.
7. Não declarar fase concluída apenas porque o código foi escrito.
8. Executar `npm run check` e `npm run test:e2e` nas mudanças aplicáveis.
9. Registrar decisões comerciais e evidências no repositório.
10. Não confundir abrir WhatsApp com mensagem enviada ou pedido aceito.


## 7. Atualização de verificação pós-merge — 04/12/2026 (BRT)

- PR #73 integrada; merge commit `58ccada38fa01996cd1dd94dba80c7dbcd23c51b`.
- GitHub Quality #203: sucesso em `npm ci`, `npm run check`, instalação Chromium e `npm run test:e2e`.
- Vercel produção: deployment `dpl_Bk78CbjzRag7stjnmw4FUybChdNM`, estado `READY`, associado à main no merge commit. Build concluiu; Vercel avisou que `engines.node=22.x` em package.json prevalece sobre a configuração de projeto 24.x. Node efetivo do build: 22.x.
- Vercel runtime logs: nenhum erro/fatal encontrado na janela consultada de 50 minutos. Variáveis principais presentes nos três ambientes, sem descriptografar valores. Chaves Google Maps/Places têm comentários que as identificam como demonstração; validar antes do lançamento.
- Supabase: consulta inicial pós-merge retornou `COMING_UP`; consulta seguinte chegou a `ACTIVE_HEALTHY` e permitiu auditoria read-only. Ver seção 8 para os findings atuais.
- `api/health.js` e `api/health/index.js` não existem. O rewrite genérico de `vercel.json` pode devolver a SPA em `/api/health`; não há health check JSON validado.
- O checkout usa `status === 'ready'` e não verifica diretamente o indicador `provisional` do catálogo. Bloquear pedidos quando o preço remoto não estiver confirmado.
- A PR #66 permanece aberta em draft e `mergeable=false`; suas correções de seed/checkout não estão na main.

O deployment READY e o CI verde validam build/testes de código, não integração remota com Supabase, catálogo, admin ou criação de pedidos. Nenhuma alteração de banco, preço, pedido, segredo ou variável foi executada nesta verificação.


## 8. Auditoria read-only do Supabase — 04/12/2026 (BRT)

- Supabase retornou a `ACTIVE_HEALTHY`; PostgreSQL 17.12.
- Sete tabelas públicas com RLS habilitado: categories, products, product_option_groups, product_options, delivery_zones, orders e order_items.
- Dados observados sem ler PII: 5 categorias, 18 produtos ativos, 0 grupos/opções, 3 zonas ativas, 1 pedido pendente e 1 item. Os 18 produtos estão em R$ 14,12 (1412 centavos), valor fictício de teste, não comercial.
- **Achado crítico:** anon e authenticated possuem SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER nas sete tabelas. TRUNCATE não é filtrado por RLS; portanto, os grants permitem truncar tabelas mesmo com RLS ativo. Não liberar acesso público/lançamento até remover e validar esses privilégios.
- Default privileges também concedem privilégios amplos a anon/authenticated para objetos criados por postgres e supabase_admin. A sequence orders_order_number_seq concede USAGE/SELECT/UPDATE aos papéis públicos.
- Policies atuais: cinco SELECT; categories/products/product_option_groups/product_options usam `true`, delivery_zones usa `active=true`; orders/order_items não têm policies.
- create_order(jsonb): SECURITY DEFINER, owner postgres, search_path fixado em public, EXECUTE apenas para service_role. handle_updated_at(): search_path mutável (`proconfig=null`), EXECUTE público.
- Drift de migrations: remoto registra create_order_rpc em 20261122220703, fix_handle_updated_at_search_path em 20261122220715 e create_order_grants em 20261128055419; main local usa timestamps diferentes para create_order_rpc/grants, não contém a migration de fix e contém align_products_menu_seed que não consta no histórico remoto.
- Advisors: 1 warning search_path; 2 info RLS sem policy; 2 FKs sem índice; 6 índices unused (não remover apenas por esse sinal em banco com baixo tráfego).
- A migration PR #66 propõe hardening, mas está draft, stale e mergeable=false; além disso, seu default privilege fix cobre postgres, enquanto o remoto também mostra ACLs de supabase_admin. Exige atualização/revisão antes de qualquer aplicação.

Nenhuma escrita foi realizada. A auditoria completa está em `documentacao/AUDITORIA-2026-12-04.md`.


### Complemento de confirmação do banco — 04/12/2026 (BRT)
- anon/authenticated têm USAGE no schema public e não têm CREATE, mas `has_table_privilege` confirmou TRUNCATE efetivo nas sete tabelas. RLS não limita TRUNCATE.
- As sete tabelas atuais pertencem a postgres. Default privileges amplos também estão registrados para postgres e supabase_admin; a proposta PR #66 cobre apenas postgres.
- Sequence orders_order_number_seq concede USAGE/SELECT/UPDATE a anon/authenticated.
- Categorias: 4 active, 1 construction. Produtos: 18 active, 9 com image_url. Os demais usam imagem local.
- apply_remote_full.sql recria handle_updated_at sem fixar search_path; não executar esse script após uma correção sem antes corrigir o próprio script.


## 9. Revalidação GROK-00/GROK-01 — 05/12/2026 (BRT)

A auditoria mais recente está em documentacao/AUDITORIA-2026-12-05.md. O Supabase está ACTIVE_HEALTHY. Os sete objetos de tabela permanecem com RLS habilitado, porém anon/authenticated ainda têm TRUNCATE e demais privilégios de escrita efetivos. As cinco policies atuais são permissivas; quatro permitem leitura sem filtro de status. orders/order_items não têm policies.

Default ACLs amplas persistem para postgres e supabase_admin. A sequence orders_order_number_seq continua acessível a anon/authenticated. create_order(jsonb) mantém EXECUTE restrito a service_role entre os papéis consultados, mas é SECURITY DEFINER com search_path=public. handle_updated_at() permanece com search_path mutável e EXECUTE público. Advisors de segurança confirmam os achados.

Histórico remoto e migrations locais continuam divergentes. O histórico remoto registra fix_handle_updated_at_search_path, mas a função atual continua sem search_path fixo. O inventário read-only não incluiu conteúdo SQL remoto, portanto o diff textual integral segue pendente.

GROK-00 e GROK-01 foram concluídos no escopo read-only. GROK-02 está bloqueado até staging isolado, revisão da migration candidata e autorização explícita. Nenhuma escrita foi feita no banco; a migration 20261205120000_harden_public_privileges.sql continua não aplicada.


## 10. Atualização pós-PR #89 — 06/12/2026

- PR #88 permanece integrada; a revisão da PR #89 identificou que snapshots de opcionais na resposta inicial da RPC não traziam `total_price_cents`, embora o valor fosse persistido em `order_item_options`.
- A correção foi integrada pela PR #90 (`8c08795d45f9f2c0b651de4ed146b8d63d35708a`): a API deriva o total em centavos quando ausente, preservando valores explícitos. Teste unitário cobre preço 175 centavos × quantidade 3 = 525 centavos.
- PR #89 foi fechada como duplicada/superseded, pois reutilizava a branch já integrada pela #88.
- CI #260 (pré-merge) e #261 (pós-merge) passaram em `npm run check` e `npm run test:e2e`; Codex review sem findings.
- Vercel Production READY no commit `8c08795`; `/api/health` HTTP 200 e `/api/admin` sem token HTTP 401.
- Nenhuma migration, escrita no Supabase, pedido de teste, seed ou alteração de preço/histórico foi executada.


## 11. Estado confirmado de segurança Supabase — 06/12/2026 (BRT)

A migration `20261206192526_grok_audit_hardening_20261206160000` já está aplicada no projeto remoto. A auditoria read-only posterior confirmou que anon/authenticated não têm INSERT/UPDATE/DELETE/TRUNCATE nas tabelas de negócio e não leem diretamente as tabelas de pedidos. A leitura pública é limitada às cinco tabelas necessárias ao catálogo/zonas, com policies que filtram status ativo. A função `create_order(jsonb)` usa `SECURITY DEFINER` com `search_path=''` e EXECUTE restrito a `service_role`; `handle_updated_at()` usa `search_path=pg_catalog`.

As tabelas de pedidos permanecem com RLS sem policies por decisão arquitetural: acesso somente pelo backend. Não adicionar policies abertas para eliminar os avisos INFO do advisor.

Default privileges do proprietário `postgres` em `public` estão restritos. Continua pendente a ACL padrão do proprietário `supabase_admin` em `public`, que inclui papéis públicos. A sessão atual não tem membership administrativo; não tentar elevar privilégios. A branch de desenvolvimento Supabase continua `MIGRATIONS_FAILED`; produção está `ACTIVE_HEALTHY`. Consulte `TURQUIA_AI_CONTEXT.md` e a seção 11 de `documentacao/AUDITORIA-EXECUCAO-GROK-2026-12-06.md` para evidências e limitações.


---

## 12. Revalidação operacional e plano vigente — 11/12/2026 (BRT)

Esta seção prevalece sobre os status operacionais antigos deste guia. Os registros anteriores permanecem como histórico, não como estado atual.

### Infraestrutura verificada

- GitHub `lnpott/Turquia-Marica`: main no commit `164f67193f068573d0757ab8c9b67ab947aed46d`.
- Vercel `turquia-marica`: deployment de produção READY, commit `164f671`.
- Homepage: HTTP 200.
- `/api/health`: HTTP 200. O handler atual é **liveness**, não consulta o Supabase e não comprova readiness.
- `/api/admin` sem token: HTTP 401, comportamento esperado.
- Supabase `turquia-lanches`: status retornado como **INACTIVE**. Não foi possível revalidar schema, migrations ou dados remotos nesta sessão.

### PR #92

PR #92 permanece aberta e mergeable, mas há dois findings pendentes: a allowlist proposta não contempla as tabelas de pedidos usadas pelo backend administrativo; e default ACL do role interno `supabase_admin` permanece como risco residual. Não mesclar antes de corrigir e revisar. A configuração de exposição deve considerar as oito tabelas usadas pela aplicação, expor somente `create_order(jsonb)` como RPC necessária, não expor `handle_updated_at()`, manter auto-exposure OFF e não conceder acesso público às tabelas de pedidos.

### Estado do produto

O código contém catálogo remoto com fallback provisório, checkout que exige catálogo/preço remoto confirmado, API/RPC de pedidos com idempotência e snapshots, e painel administrativo protegido. Isso é implementação de código; a integração ponta a ponta precisa ser repetida após a recuperação do banco.

### Próxima sequência

Seguir obrigatoriamente [documentacao/PLANO-EXECUCAO-2026-12-11.md](documentacao/PLANO-EXECUCAO-2026-12-11.md): P0 recuperar/auditar Supabase; P1 corrigir PR #92/Data API; P2 validar integração; P3 confirmar dados comerciais; P4 consolidar evidências; P5 piloto e lançamento controlado.

Não executar reset, drop, truncate, seed, `db push`, `migration repair`, alteração de preços ou pedido real sem diagnóstico e autorização específica. Meta de custo adicional permanece R$ 0 / US$ 0.


---

## 13. Auditoria P0 do Supabase — 12/12/2026

Consulta atual confirmou o projeto `turquia-lanches` como `ACTIVE_HEALTHY`. Oito tabelas existem, todas com RLS; os dados estão preservados: 5 categorias, 18 produtos, 3 zonas, 1 pedido e 1 item. Não foi necessária restauração.

Grants efetivos atuais foram verificados: `anon`/`authenticated` têm leitura de catálogo/zonas, sem escrita pública; as tabelas de pedidos não concedem acesso direto a esses papéis. `create_order(jsonb)` é executável apenas por `service_role`, com SECURITY DEFINER e search_path vazio.

P0 permanece aberto por divergência do migration ledger remoto em relação aos arquivos do GitHub, default ACL amplo para objetos futuros criados por `supabase_admin` e status `MIGRATIONS_FAILED` da branch Supabase listada como main. A sessão atual não é membro de `supabase_admin`, então não pode alterar seus default privileges.

Evidência completa: [documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md](documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md). Não executar db push, migration repair, reset ou reaplicação até reconciliação formal.
