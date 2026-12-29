# Auditoria P0 do Supabase — Turquia Lanches

**Data:** 12/12/2026 (UTC; consultas feitas nesta sessão)  
**Projeto:** `turquia-lanches`  
**Project ref:** `sxpsewnfgpkppqivzvcc`  
**Região:** `sa-east-1`  
**Escopo:** diagnóstico somente leitura. Nenhuma alteração foi aplicada ao banco.

## 1. Resultado executivo

<badge> P0 em andamento </badge>

O projeto está atualmente `ACTIVE_HEALTHY`. Não foi necessário chamar restauração. O schema esperado existe, os dados históricos estão presentes e as permissões efetivas para `anon`/`authenticated` estão restritas como esperado nas tabelas atuais.

P0 **não está concluído** por três bloqueios:
1. Divergência relevante entre o histórico remoto de migrations e os arquivos versionados no GitHub.
2. Default privileges de objetos futuros criados pelo role interno `supabase_admin` ainda incluem permissões para `anon` e `authenticated`; a sessão atual é `postgres` e não é membro de `supabase_admin`, portanto não pode corrigir esses defaults.
3. A branch Supabase listada como `main` retorna `MIGRATIONS_FAILED`, embora o projeto principal esteja `ACTIVE_HEALTHY` e `preview_project_status` esteja `ACTIVE_HEALTHY`. A causa precisa ser identificada antes de qualquer sincronização.

## 2. Disponibilidade e preservação de dados

| Verificação | Resultado |
|---|---|
| `get_project` | `ACTIVE_HEALTHY` |
| PostgreSQL | 17.12 |
| Região | São Paulo (`sa-east-1`) |
| Tabelas esperadas | 8 de 8 encontradas |
| RLS | habilitado nas 8 tabelas |
| Contagens | conferidas diretamente por SQL read-only |
| Escrita no banco nesta auditoria | nenhuma |

### Contagens verificadas

| Tabela | Linhas |
|---|---:|
| categories | 5 |
| products | 18 |
| product_option_groups | 0 |
| product_options | 0 |
| delivery_zones | 3 |
| orders | 1 |
| order_items | 1 |
| order_item_options | 0 |

Os registros históricos estão presentes. Existe um pedido pendente; dados pessoais e conteúdo do pedido não foram expostos neste relatório. Não inserir, atualizar ou excluir registros como parte da reconciliação de migrations.

## 3. Tabelas, RLS, policies e grants efetivos

- As oito tabelas estão com RLS habilitado.
- As cinco tabelas de catálogo/entrega possuem policies de SELECT para `anon` e `authenticated`, limitadas a categorias/produtos/opções ativos e zonas ativas.
- As três tabelas de pedidos (`orders`, `order_items`, `order_item_options`) não possuem policies de cliente. Isso é coerente com o desenho atual, desde que não recebam grants diretos a esses papéis.
- Testes com `has_table_privilege` confirmaram que `anon` não possui SELECT, INSERT, UPDATE, DELETE ou TRUNCATE em `orders`; `authenticated` não possui SELECT/UPDATE em `orders`.
- `anon` não possui INSERT/UPDATE/DELETE/TRUNCATE em `products`.
- `service_role` possui os privilégios operacionais esperados para backend nas tabelas.
- A migration remota `20261212013105_revoke_catalog_write_grants_anon_authenticated` está aplicada e revoga INSERT/UPDATE/DELETE do catálogo para `anon` e `authenticated`. A hardening anterior já revogava ALL, incluindo TRUNCATE, e as verificações efetivas confirmam ausência desses privilégios.

### Funções

| Função | Segurança | search_path | EXECUTE público |
|---|---|---|---|
| `create_order(jsonb)` | SECURITY DEFINER | vazio | negado |
| `handle_updated_at()` | SECURITY INVOKER | `pg_catalog` | negado |

`create_order(jsonb)` só concede EXECUTE a `service_role`. A função usa nomes de objetos qualificados e calcula preços no banco. Não foi chamada durante a auditoria.

## 4. Default privileges: risco residual confirmado

A consulta a `pg_default_acl` mostrou:

- Defaults do owner `postgres` em `public`: sem concessões futuras a `anon`/`authenticated`; funções também não recebem EXECUTE público.
- Defaults do owner `supabase_admin` em `public`: concedem permissões amplas de tabelas e sequences, além de EXECUTE de funções, a `anon`, `authenticated` e `service_role`.

A sessão SQL está como `postgres`; `pg_has_role(current_user, 'supabase_admin', 'MEMBER')` retornou false. Portanto, não é possível alterar os default privileges desse owner a partir desta sessão. Não tentar contornar a restrição ou elevar privilégios. A correção precisa de uma sessão administrativa autorizada pelo Supabase/owner, ou orientação oficial do suporte.

**Impacto:** não foi encontrado acesso público amplo nas oito tabelas atuais. O risco é para objetos futuros criados por `supabase_admin` no schema `public`. Manter controle de criação de objetos e revisar ACL após cada alteração até a correção.

## 5. Divergência do histórico de migrations

### Histórico remoto retornado pelo Supabase

| Version | Name |
|---|---|
| 20261121205545 | init_schema |
| 20261121211412 | delivery_zones_and_triggers |
| 20261122220703 | create_order_rpc |
| 20261122220715 | fix_handle_updated_at_search_path |
| 20261128055419 | create_order_grants |
| 20261205203942 | grok_03_order_option_snapshots |
| 20261206192526 | grok_audit_hardening_20261206160000 |
| 20261212013105 | revoke_catalog_write_grants_anon_authenticated |

### Arquivos em `main` no GitHub

- `20261121205545_init_schema.sql`
- `20261121211412_delivery_zones_and_triggers.sql`
- `20261122214600_create_order_rpc.sql`
- `20261123024500_create_order_grants.sql`
- `20261128120000_align_products_menu_seed.sql`
- `20261205120000_harden_public_privileges.sql`
- `20261205203942_grok_03_order_option_snapshots.sql`
- `20261206192526_grok_audit_hardening_20261206160000.sql`

### Divergências confirmadas

1. O remoto registra `20261122220703_create_order_rpc`; o arquivo no GitHub tem timestamp `20261122214600`. Os conteúdos não devem ser presumidos idênticos.
2. O remoto registra `20261122220715_fix_handle_updated_at_search_path`, ausente como arquivo separado no repositório.
3. O remoto registra `20261128055419_create_order_grants`; o GitHub contém arquivo com o mesmo nome, mas timestamp diferente (`20261123024500`).
4. O remoto não lista `20261128120000_align_products_menu_seed`.
5. O remoto não lista `20261205120000_harden_public_privileges`. Esse arquivo está explicitamente marcado como preparado para revisão e não aplicar em produção antes de reconciliar o histórico. Não aplicar.
6. O remoto registra `20261212013105_revoke_catalog_write_grants_anon_authenticated`, ausente no repositório.

### Consequência

**Não executar `supabase db push`, `migration repair`, reset ou reaplicação de migrations.** Primeiro reconstruir a sequência correta a partir dos statements remotos, dos arquivos versionados e dos commits/PRs que os introduziram. Criar uma proposta de reconciliação versionada e revisada; preservar a migration ledger remota e os dados.

## 6. Branch Supabase

A listagem retornou uma branch chamada `main`, `is_default=true`, com `status=MIGRATIONS_FAILED` e `preview_project_status=ACTIVE_HEALTHY`. O projeto principal continua `ACTIVE_HEALTHY`. A semântica exata do status da branch e a causa do erro ainda precisam ser confirmadas. Não fazer reset/rebase/merge nessa branch antes de obter diagnóstico.

## 7. Advisors

A consulta de issues com severidade warning/critical retornou zero findings. Na severidade informativa, foram reportados:
- RLS habilitado sem policy nas três tabelas de pedidos. É intencional no modelo atual se grants públicos permanecerem ausentes.
- Nove índices marcados como não utilizados. Não remover: o projeto tem tráfego baixo e ausência de uso não demonstra redundância.

Os checks de segurança, performance e health retornaram status complete. Isso não substitui a análise dos default ACL e do histórico de migrations acima.

## 8. Próximas ações

1. Obter diagnóstico da branch Supabase `MIGRATIONS_FAILED` sem reset/rebase.
2. Reconciliar o histórico remoto com os arquivos do GitHub, identificando migrations aplicadas, arquivos locais não aplicados e conteúdo divergente.
3. Preparar migration ausente `20261212013105` no repositório, sem reaplicá-la ao banco.
4. Resolver o default ACL de `supabase_admin` por via administrativa autorizada; até lá, manter a criação de objetos por esse owner sob controle.
5. Confirmar a configuração efetiva de exposição da Data API no dashboard e seguir para P1/PR #92 somente depois de fechar o inventário.

## 9. Alterações realizadas

Nenhuma. Esta auditoria executou apenas leituras:
- `get_project`, `list_tables`, `list_migrations`, `list_branches`, `get_issues`, `list_extensions`;
- consultas SELECT em catálogos do PostgreSQL, grants, policies, funções, default ACL e contagens.

Nenhuma migration, SQL de escrita, seed, pedido de teste ou alteração de configuração foi executada.


## 10. Logs consultados

Foi feita consulta read-only aos logs PostgreSQL das últimas 24 horas. Não foi encontrado evento de erro de execução de migration nesse intervalo. Foram observadas duas mensagens do `postgres_exporter` informando ausência da relação `realtime.subscription`; não há evidência suficiente para associá-las ao estado `MIGRATIONS_FAILED` da branch ou ao funcionamento do catálogo/pedidos.

A consulta de logs não substitui o diagnóstico da branch. O status `MIGRATIONS_FAILED` permanece pendente até identificar sua origem no painel/serviço de branches.


## Atualização de execução — 12/12/2026

- PR #92 foi merged (`ce846fc`), corrigindo a allowlist documental: as oito tabelas públicas devem ser expostas para suportar catálogo e API administrativa, mantendo `orders`, `order_items` e `order_item_options` sem GRANT/policies para `anon`/`authenticated`. Expor também `create_order(jsonb)`; manter `handle_updated_at()` fora e auto-exposure OFF.
- PR #94 foi merged (`dbd72e4`) para alinhar a pasta local às oito migrations remotas. Os dois arquivos locais não aplicados foram preservados em `supabase/drafts/`. Nenhum SQL foi executado no banco.
- A configuração de Exposed tables/functions continua pendente no Dashboard, pois os conectores disponíveis não permitem alterar esses toggles.
- A branch Supabase `main` ainda retorna `MIGRATIONS_FAILED`, embora o preview esteja `ACTIVE_HEALTHY`; não executar reset/rebase até diagnóstico.
- O risco de default ACL de `supabase_admin` foi documentado como residual e monitorável; não tentar assumir a role.
