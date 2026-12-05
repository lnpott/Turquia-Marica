-- ============================================================
-- Turquia Lanches — Fase B: auditoria READ-ONLY do Supabase
-- Uso: Dashboard → SQL Editor → New query → Run
-- NÃO contém UPDATE/DELETE/TRUNCATE/DDL/GRANT/REVOKE.
-- Colar o resultado no REGISTRO-OPERACIONAL ou na PR de ops.
-- Projeto ref: sxpsewnfgpkppqivzvcc
-- ============================================================

-- 1) Contagens (sem PII)
SELECT 'categories' AS tabela, count(*)::int AS n FROM public.categories
UNION ALL SELECT 'products', count(*)::int FROM public.products
UNION ALL SELECT 'products_active', count(*)::int FROM public.products WHERE status = 'active'
UNION ALL SELECT 'products_price_1412', count(*)::int FROM public.products WHERE price_cents = 1412
UNION ALL SELECT 'product_option_groups', count(*)::int FROM public.product_option_groups
UNION ALL SELECT 'product_options', count(*)::int FROM public.product_options
UNION ALL SELECT 'delivery_zones', count(*)::int FROM public.delivery_zones
UNION ALL SELECT 'delivery_zones_active', count(*)::int FROM public.delivery_zones WHERE active
UNION ALL SELECT 'orders', count(*)::int FROM public.orders
UNION ALL SELECT 'order_items', count(*)::int FROM public.order_items;

-- 2) RLS ligado?
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled, c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN (
    'categories','products','product_option_groups','product_options',
    'delivery_zones','orders','order_items'
  )
ORDER BY 1;

-- 3) Policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
ORDER BY tablename, policyname;

-- 4) Grants de tabela (foco anon / authenticated) — TRUNCATE é o crítico
SELECT grantee, table_name, privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN (
    'categories','products','product_option_groups','product_options',
    'delivery_zones','orders','order_items'
  )
  AND grantee IN ('anon','authenticated','PUBLIC','service_role')
ORDER BY table_name, grantee, privilege_type;

-- 5) Privilegio TRUNCATE efetivo (confirmação has_table_privilege)
SELECT t.tablename,
  has_table_privilege('anon', format('public.%I', t.tablename), 'TRUNCATE') AS anon_truncate,
  has_table_privilege('authenticated', format('public.%I', t.tablename), 'TRUNCATE') AS auth_truncate,
  has_table_privilege('anon', format('public.%I', t.tablename), 'INSERT') AS anon_insert,
  has_table_privilege('anon', format('public.%I', t.tablename), 'UPDATE') AS anon_update,
  has_table_privilege('anon', format('public.%I', t.tablename), 'DELETE') AS anon_delete,
  has_table_privilege('anon', format('public.%I', t.tablename), 'SELECT') AS anon_select
FROM (VALUES
  ('categories'),('products'),('product_option_groups'),('product_options'),
  ('delivery_zones'),('orders'),('order_items')
) AS t(tablename)
ORDER BY 1;

-- 6) Sequence de pedidos
SELECT grantee, privilege_type
FROM information_schema.usage_privileges
WHERE object_schema = 'public'
  AND object_name = 'orders_order_number_seq'
  AND grantee IN ('anon','authenticated','PUBLIC','service_role')
ORDER BY 1, 2;

-- 7) Funções create_order e handle_updated_at
SELECT p.proname,
  pg_get_function_identity_arguments(p.oid) AS args,
  p.prosecdef AS security_definer,
  p.proconfig AS config_search_path
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN ('create_order','handle_updated_at');

SELECT routine_name, grantee, privilege_type
FROM information_schema.routine_privileges
WHERE routine_schema = 'public'
  AND routine_name IN ('create_order','handle_updated_at')
  AND grantee IN ('anon','authenticated','PUBLIC','service_role','postgres')
ORDER BY 1, 2, 3;

-- 8) Histórico de migrations (se tabela supabase_migrations existir)
SELECT version, name
FROM supabase_migrations.schema_migrations
ORDER BY version;

-- 9) Owners das tabelas
SELECT c.relname, pg_catalog.pg_get_userbyid(c.relowner) AS owner
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relkind = 'r'
  AND c.relname IN (
    'categories','products','product_option_groups','product_options',
    'delivery_zones','orders','order_items'
  )
ORDER BY 1;
