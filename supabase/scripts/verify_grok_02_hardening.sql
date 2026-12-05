-- GROK-02: verificações read-only pós-hardening.
-- Executar em staging após aplicar a migration.
-- Não altera dados, schema ou permissões.

-- A) Nenhum privilégio de mutação/administração para anon/authenticated nas 7 tabelas.
WITH target_tables(table_name) AS (
  VALUES
    ('categories'), ('products'), ('product_option_groups'),
    ('product_options'), ('delivery_zones'), ('orders'), ('order_items')
),
target_roles(role_name) AS (VALUES ('anon'), ('authenticated')),
privileges(privilege_name) AS (
  VALUES ('INSERT'), ('UPDATE'), ('DELETE'), ('TRUNCATE'),
         ('REFERENCES'), ('TRIGGER'), ('MAINTAIN')
)
SELECT
  r.role_name,
  t.table_name,
  p.privilege_name,
  has_table_privilege(r.role_name, format('public.%I', t.table_name), p.privilege_name) AS is_granted
FROM target_roles r
CROSS JOIN target_tables t
CROSS JOIN privileges p
ORDER BY r.role_name, t.table_name, p.privilege_name;

-- B) A leitura pública é permitida apenas no catálogo e zonas.
SELECT
  role_name,
  table_name,
  has_table_privilege(role_name, format('public.%I', table_name), 'SELECT') AS can_select
FROM (VALUES ('anon'), ('authenticated')) roles(role_name)
CROSS JOIN (VALUES
  ('categories'), ('products'), ('product_option_groups'),
  ('product_options'), ('delivery_zones'), ('orders'), ('order_items')
) tables_to_check(table_name)
ORDER BY role_name, table_name;

-- C) Sequence: anon/authenticated sem acesso; service_role preservado.
SELECT
  has_sequence_privilege('anon', 'public.orders_order_number_seq', 'USAGE') AS anon_usage,
  has_sequence_privilege('anon', 'public.orders_order_number_seq', 'SELECT') AS anon_select,
  has_sequence_privilege('anon', 'public.orders_order_number_seq', 'UPDATE') AS anon_update,
  has_sequence_privilege('authenticated', 'public.orders_order_number_seq', 'USAGE') AS authenticated_usage,
  has_sequence_privilege('authenticated', 'public.orders_order_number_seq', 'SELECT') AS authenticated_select,
  has_sequence_privilege('authenticated', 'public.orders_order_number_seq', 'UPDATE') AS authenticated_update,
  has_sequence_privilege('service_role', 'public.orders_order_number_seq', 'USAGE') AS service_role_usage;

-- D) RPC: somente service_role pode executar; search_path deve estar vazio.
SELECT
  has_function_privilege('anon', 'public.create_order(jsonb)', 'EXECUTE') AS anon_execute,
  has_function_privilege('authenticated', 'public.create_order(jsonb)', 'EXECUTE') AS authenticated_execute,
  has_function_privilege('service_role', 'public.create_order(jsonb)', 'EXECUTE') AS service_role_execute,
  p.prosecdef AS security_definer,
  p.proconfig AS function_settings
FROM pg_proc p
WHERE p.oid = 'public.create_order(jsonb)'::regprocedure;

-- E) Trigger function: sem EXECUTE público e search_path vazio.
SELECT
  has_function_privilege('anon', 'public.handle_updated_at()', 'EXECUTE') AS anon_execute,
  has_function_privilege('authenticated', 'public.handle_updated_at()', 'EXECUTE') AS authenticated_execute,
  p.proconfig AS function_settings
FROM pg_proc p
WHERE p.oid = 'public.handle_updated_at()'::regprocedure;

-- F) Policies finais: conferir role, comando e expressões (sem policy de pedidos).
SELECT schemaname, tablename, policyname, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- G) Default ACLs: não pode haver grants de anon/authenticated/PUBLIC
-- para tables, sequences ou functions criadas por postgres/supabase_admin.
SELECT
  d.defaclrole::regrole::text AS creator_role,
  COALESCE(n.nspname, '*GLOBAL*') AS schema_name,
  d.defaclobjtype AS object_type,
  CASE WHEN a.grantee = 0 THEN 'PUBLIC' ELSE a.grantee::regrole::text END AS grantee,
  a.privilege_type
FROM pg_default_acl d
LEFT JOIN pg_namespace n ON n.oid = d.defaclnamespace
CROSS JOIN LATERAL aclexplode(d.defaclacl) a
WHERE d.defaclrole IN ('postgres'::regrole, 'supabase_admin'::regrole)
  AND a.grantee IN (0, 'anon'::regrole, 'authenticated'::regrole)
ORDER BY creator_role, schema_name, object_type, grantee, privilege_type;

-- Critério: A = tudo false; B = SELECT true somente nas 5 tabelas de catálogo;
-- C = anon/authenticated false e service_role true; D/E = EXECUTE público false;
-- D/E function_settings contém search_path vazio; F sem policies em orders/order_items;
-- G sem linhas de grants públicos indevidos.
