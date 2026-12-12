# Reconciliação do histórico de migrations Supabase — 12/12/2026

## Objetivo

Alinhar `supabase/migrations` ao histórico efetivamente aplicado no projeto Supabase `sxpsewnfgpkppqivzvcc`, sem executar SQL no banco, sem alterar dados e sem reparar manualmente a tabela de histórico.

## Histórico remoto confirmado

O banco contém exatamente estas oito versões aplicadas:

| Versão | Migration |
|---|---|
| 20261121205545 | init_schema |
| 20261121211412 | delivery_zones_and_triggers |
| 20261122220703 | create_order_rpc |
| 20261122220715 | fix_handle_updated_at_search_path |
| 20261128055419 | create_order_grants |
| 20261205203942 | grok_03_order_option_snapshots |
| 20261206192526 | grok_audit_hardening_20261206160000 |
| 20261212013105 | revoke_catalog_write_grants_anon_authenticated |

## Alterações feitas somente no Git

- Renomeada a migration local `20261122214600_create_order_rpc.sql` para a versão remota `20261122220703`. O SQL normalizado foi comparado com o statement remoto e corresponde.
- Renomeada `20261123024500_create_order_grants.sql` para `20261128055419`. O SQL normalizado corresponde ao statement remoto.
- Adicionada a migration remota ausente `20261122220715_fix_handle_updated_at_search_path.sql` com o SQL lido do histórico remoto.
- Adicionada a migration remota ausente `20261212013105_revoke_catalog_write_grants_anon_authenticated.sql` com o SQL lido do histórico remoto.
- Movida `20261128120000_align_products_menu_seed.sql` para `supabase/drafts/`: ela não consta no histórico remoto e contém alterações de catálogo/preços ilustrativos. Foi preservada, mas retirada da pasta executável de migrations.
- Movida `20261205120000_harden_public_privileges.sql` para `supabase/drafts/`: ela não consta no histórico remoto e foi substituída pelo hardening aplicado em `20261206192526`. Foi preservada, mas retirada da pasta executável de migrations.

As versões `20261121205545`, `20261121211412`, `20261205203942` e `20261206192526` foram comparadas com os statements remotos após normalização de comentários, espaços e delimitadores; o conteúdo SQL corresponde. A versão `20261205203942` mantém no arquivo local comentários explicativos e não reproduz os delimitadores transacionais externos do statement remoto; o corpo SQL corresponde.

## Segurança e limites

- Nenhuma migration foi aplicada ao banco nesta operação.
- Nenhum `db push`, `migration repair`, reset, rebase ou merge de branch Supabase foi executado.
- Nenhum dado comercial, preço, produto, zona ou pedido foi alterado.
- Os dois arquivos não aplicados foram preservados em `supabase/drafts/`, fora da pasta que o CLI executa como migrations.
- A reconciliação por timestamp é necessária porque o Supabase compara as versões locais com `supabase_migrations.schema_migrations`. O PR deve ser revisado e os checks executados antes de qualquer futura operação de banco.

## Resultado esperado após merge

A pasta `supabase/migrations` passa a conter as mesmas oito versões do histórico remoto. Isso remove os falsos pendentes causados por timestamps locais divergentes e evita que os dois drafts sejam executados acidentalmente por um futuro `db push`.

Referência oficial: https://supabase.com/docs/guides/deployment/database-migrations
