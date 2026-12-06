-- GROK audit hardening: post-apply verification only (read-only).
-- Expected: anon/authenticated may SELECT only published catalog and active zones;
-- no public write/TRUNCATE on any business table; order tables are not publicly readable.
SELECT
  c.relname AS table_name,
  r.rolname AS role_name,
  has_table_privilege(r.rolname, c.oid, 'SELECT') AS can_select,
  has_table_privilege(r.rolname, c.oid, 'INSERT') AS can_insert,
  has_table_privilege(r.rolname, c.oid, 'UPDATE') AS can_update,
  has_table_privilege(r.rolname, c.oid, 'DELETE') AS can_delete,
  has_table_privilege(r.rolname, c.oid, 'TRUNCATE') AS can_truncate
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
CROSS JOIN (VALUES ('anon'), ('authenticated'), ('service_role')) AS r(rolname)
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN (
    'categories', 'products', 'product_option_groups', 'product_options',
    'delivery_zones', 'orders', 'order_items', 'order_item_options'
  )
ORDER BY c.relname, r.rolname;

SELECT
  p.proname,
  p.proconfig,
  has_function_privilege('anon', p.oid, 'EXECUTE') AS anon_can_execute,
  has_function_privilege('authenticated', p.oid, 'EXECUTE') AS authenticated_can_execute,
  has_function_privilege('service_role', p.oid, 'EXECUTE') AS service_role_can_execute
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('create_order', 'handle_updated_at')
ORDER BY p.proname;

SELECT tablename, policyname, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

SELECT to_regclass('public.idx_product_option_groups_product_id') AS product_option_groups_product_id_index;

-- Default ACLs by object owner. A remaining anon/authenticated grant under
-- supabase_admin is an administrative follow-up if the executor lacks membership.
SELECT
  d.defaclrole::regrole AS owner_role,
  d.defaclobjtype AS object_type,
  d.defaclacl AS default_acl
FROM pg_default_acl d
LEFT JOIN pg_namespace n ON n.oid = d.defaclnamespace
WHERE n.nspname = 'public'
ORDER BY owner_role, object_type;
