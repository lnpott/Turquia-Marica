# Auditoria GROK-00/GROK-01 — Supabase read-only

**Data:** 05/12/2026 (BRT)  
**Branch de referência:** main  
**Commit de referência:** 026040bf6966d9268755c150a6454bbc2499b6d3  
**Projeto Supabase:** turquia-lanches — sxpsewnfgpkppqivzvcc  
**Região / engine:** sa-east-1 / PostgreSQL 17.12  
**Status observado:** ACTIVE_HEALTHY  
**Escopo:** reconhecimento e reconciliação read-only. Nenhuma escrita foi realizada.

## 1. Baseline GitHub e Vercel

- Repositório: lnpott/Turquia-Marica; branch padrão: main.
- Commit auditado: 026040bf6966d9268755c150a6454bbc2499b6d3.
- PRs abertas no momento da consulta: nenhuma.
- PR #80: merged; merge commit 1d1d020756c09e4f1c2175b7d8046eeb2df17c32.
- PR #79: merged; merge commit 026040bf6966d9268755c150a6454bbc2499b6d3.
- Check reportado para o commit 026040b: Vercel success.
- Deployment de produção mais recente consultado: READY, commit 026040bf6966d9268755c150a6454bbc2499b6d3, branch main. Deployment ID dpl_FfzgEHxQkLY8YqtBFehqbpWbdVG6.
- Não havia PR aberta aguardando resolução de conflito no momento da consulta.

## 2. Estrutura e dados observados

O projeto está ACTIVE_HEALTHY. As sete tabelas públicas têm RLS habilitado:

- categories
- products
- product_option_groups
- product_options
- delivery_zones
- orders
- order_items

Contagens consultadas por SELECT, sem retornar dados pessoais:
- categories: 5
- products: 18
- product_option_groups: 0
- product_options: 0
- delivery_zones: 3
- orders: 1
- order_items: 1

Os 18 produtos estão ativos e todos têm price_cents=1412 (R$ 14,12). É preço fictício/de teste, não preço comercial aprovado. Não foram lidos nomes, telefones, endereços ou conteúdo do pedido existente.

Todas as sete tabelas são de propriedade de postgres. A sequence orders_order_number_seq também pertence a postgres.

## 3. Policies RLS — inventário completo de public

Foram encontradas cinco policies, todas PERMISSIVE, comando SELECT e role {public}:

| Tabela | Policy | USING |
|---|---|---|
| categories | Permitir leitura publica de categorias ativas | true |
| products | Permitir leitura publica de produtos ativos | true |
| product_option_groups | Permitir leitura publica de grupos de opcionais | true |
| product_options | Permitir leitura publica de itens de opcionais | true |
| delivery_zones | Permitir leitura publica de zonas de entrega | active = true |

Não foram encontradas policies para orders e order_items. A ausência de policy mantém o bloqueio de acesso por linha nessas tabelas, mas não neutraliza privilégios de tabela como TRUNCATE. As quatro policies de catálogo não filtram efetivamente status ativo, apesar dos nomes.

Como as policies são permissivas, políticas adicionais não garantem restrição se as antigas permissivas continuarem ativas. A revisão de hardening deve substituir/remover as policies antigas e testar o resultado por papel.

## 4. Privilégios efetivos e sequences

Consulta de has_table_privilege confirmou que anon e authenticated têm, em cada uma das sete tabelas:

SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER.

O papel service_role também apresenta esses privilégios, compatível com seu uso privilegiado server-side. Não foram feitas tentativas destrutivas.

TRUNCATE não é filtrado por RLS. Portanto, este é um bloqueio crítico de segurança, inclusive para orders e order_items.

A sequence orders_order_number_seq concede a anon e authenticated USAGE, SELECT e UPDATE.

## 5. Default privileges e roles criadores

Foram observados default ACLs amplos para objetos criados por ambos os roles:

- postgres
- supabase_admin

Para tabelas, os defaults incluem privilégios públicos amplos, inclusive INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER. Para sequences, incluem USAGE, SELECT e UPDATE. Para funções, incluem EXECUTE.

O role supabase_admin está marcado como superuser no catálogo de roles consultado; postgres não está marcado como superuser nesse catálogo, mas pode criar roles e databases. O inventário confirma que a migration candidata deve continuar cobrindo os dois criadores relevantes e que o papel efetivo de cada um precisa ser considerado na estratégia de staging.

## 6. Functions e triggers

- create_order(jsonb): owner postgres; SECURITY DEFINER; proconfig search_path=public; EXECUTE negado a anon e authenticated e permitido a service_role.
- handle_updated_at(): owner postgres; não SECURITY DEFINER; proconfig NULL; EXECUTE permitido a anon, authenticated e service_role.
- A definição atual de handle_updated_at não contém SET search_path.
- Triggers observados: BEFORE UPDATE em categories, orders e products, todos chamando handle_updated_at().

O histórico remoto inclui migration chamada fix_handle_updated_at_search_path, mas a função observada continua sem search_path fixo. A presença da migration no histórico não comprova que seu efeito esteja vigente.

A função create_order é SECURITY DEFINER com search_path=public. Embora o EXECUTE esteja restrito corretamente a service_role no snapshot consultado, a configuração deve ser revisada em GROK-02/03, inclusive proteção contra resolução de objetos em schemas não confiáveis.

## 7. Histórico de migrations e drift

Histórico remoto listado pelo Supabase:

1. 20261121205545 init_schema
2. 20261121211412 delivery_zones_and_triggers
3. 20261122220703 create_order_rpc
4. 20261122220715 fix_handle_updated_at_search_path
5. 20261128055419 create_order_grants

Arquivos locais identificados no repositório:

1. 20261121205545_init_schema.sql
2. 20261121211412_delivery_zones_and_triggers.sql
3. 20261122214600_create_order_rpc.sql
4. 20261123024500_create_order_grants.sql
5. 20261128120000_align_products_menu_seed.sql

Divergências:
- create_order_rpc: timestamp local 20261122214600 versus remoto 20261122220703.
- create_order_grants: timestamp local 20261123024500 versus remoto 20261128055419.
- fix_handle_updated_at_search_path consta no histórico remoto, mas não há arquivo local equivalente no inventário consultado e o efeito não está presente na função atual.
- align_products_menu_seed existe localmente, mas não aparece no histórico remoto.

Limitação: o conector forneceu o histórico remoto e o schema efetivo, mas não o conteúdo-fonte dos arquivos SQL remotos. Assim, foi possível comparar nomes/timestamps e efeitos observáveis no schema; não foi possível fazer diff textual integral entre o SQL originalmente aplicado e os arquivos locais. Não executar migration repair ou db push com base apenas neste relatório.

## 8. Advisors

Segurança:
- WARN function_search_path_mutable: public.handle_updated_at.
- INFO rls_enabled_no_policy: public.orders e public.order_items.

Performance:
- INFO unindexed_foreign_keys: product_option_groups.product_id e product_options.group_id sem índice de cobertura.
- INFO unused_index: seis índices aparecem sem uso. Em ambiente com pouco tráfego, isso não justifica remoção isoladamente.

## 9. Estado da migration candidata

supabase/migrations/20261205120000_harden_public_privileges.sql foi lida no repositório, mas NÃO foi aplicada.

A proposta precisa de revisão antes de staging:
- inventário de policies atual deve ser refletido exatamente; remover/substituir as policies permissivas antigas;
- garantir que grants efetivos e defaults de postgres e supabase_admin sejam neutralizados;
- confirmar assinatura, owner e configuração de segurança das funções;
- revisar search_path de create_order(jsonb), além de handle_updated_at();
- definir matriz de privilégios para service_role e papéis públicos;
- preparar testes não destrutivos e um teste controlado de negação de TRUNCATE em ambiente isolado.

A migration não está autorizada para produção. Não executar SQL, DDL, DML, GRANT, REVOKE, seed, db push, migration repair, reset ou criação de pedido real nesta etapa.

## 10. Conclusão e gates

**GROK-00:** baseline concluído com evidências atuais de GitHub, Vercel e Supabase.

**GROK-01:** inventário read-only concluído para schema, policies, owners, grants efetivos, default ACLs, sequence, funções, triggers, histórico de migrations e advisors. Reconciliação textual integral do SQL remoto permanece limitada pela ausência dos artefatos SQL remotos.

**GROK-02:** BLOQUEADO. Não iniciar hardening até:
1. existir staging isolado ou estratégia equivalente aprovada;
2. migration ser revisada contra o inventário atual;
3. haver plano de rollback e testes por papel;
4. autorização explícita para a operação no ambiente de staging.

Nenhuma escrita foi realizada no Supabase. Nenhum preço, pedido, segredo, variável Vercel ou deployment foi alterado.
