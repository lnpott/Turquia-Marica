-- GROK audit remediation: least-privilege Data API, function search_path and FK index.
-- No customer/order/catalog data is modified.
BEGIN;

-- Remove inherited and direct client privileges, including TRUNCATE (not governed by RLS).
REVOKE ALL PRIVILEGES ON TABLE
  public.categories,
  public.products,
  public.product_option_groups,
  public.product_options,
  public.delivery_zones,
  public.orders,
  public.order_items,
  public.order_item_options
FROM anon, authenticated, PUBLIC;

-- Public clients may only read published catalog and active delivery zones.
GRANT SELECT ON TABLE
  public.categories,
  public.products,
  public.product_option_groups,
  public.product_options,
  public.delivery_zones
TO anon, authenticated;

-- Preserve the server-side service role workflow explicitly.
GRANT SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER ON TABLE
  public.categories,
  public.products,
  public.product_option_groups,
  public.product_options,
  public.delivery_zones,
  public.orders,
  public.order_items,
  public.order_item_options
TO service_role;

DROP POLICY IF EXISTS "Permitir leitura publica de categorias ativas" ON public.categories;
CREATE POLICY "Permitir leitura publica de categorias ativas"
  ON public.categories FOR SELECT TO anon, authenticated
  USING (status = 'active');

DROP POLICY IF EXISTS "Permitir leitura publica de produtos ativos" ON public.products;
CREATE POLICY "Permitir leitura publica de produtos ativos"
  ON public.products FOR SELECT TO anon, authenticated
  USING (
    status = 'active'
    AND EXISTS (
      SELECT 1 FROM public.categories c
      WHERE c.id = products.category_id AND c.status = 'active'
    )
  );

DROP POLICY IF EXISTS "Permitir leitura publica de grupos de opcionais" ON public.product_option_groups;
CREATE POLICY "Permitir leitura publica de grupos de opcionais"
  ON public.product_option_groups FOR SELECT TO anon, authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.products p
      JOIN public.categories c ON c.id = p.category_id
      WHERE p.id = product_option_groups.product_id
        AND p.status = 'active'
        AND c.status = 'active'
    )
  );

DROP POLICY IF EXISTS "Permitir leitura publica de itens de opcionais" ON public.product_options;
CREATE POLICY "Permitir leitura publica de itens de opcionais"
  ON public.product_options FOR SELECT TO anon, authenticated
  USING (
    status = 'active'
    AND EXISTS (
      SELECT 1
      FROM public.product_option_groups g
      JOIN public.products p ON p.id = g.product_id
      JOIN public.categories c ON c.id = p.category_id
      WHERE g.id = product_options.group_id
        AND p.status = 'active'
        AND c.status = 'active'
    )
  );

DROP POLICY IF EXISTS "Permitir leitura publica de zonas de entrega" ON public.delivery_zones;
CREATE POLICY "Permitir leitura publica de zonas de entrega"
  ON public.delivery_zones FOR SELECT TO anon, authenticated
  USING (active = true);

-- Orders and their line/snapshot tables remain inaccessible directly to public roles.
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated, PUBLIC;
GRANT USAGE, SELECT, UPDATE ON ALL SEQUENCES IN SCHEMA public TO service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public.create_order(jsonb) FROM anon, authenticated, PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO service_role;
ALTER FUNCTION public.create_order(jsonb) SET search_path = '';

REVOKE ALL PRIVILEGES ON FUNCTION public.handle_updated_at() FROM anon, authenticated, PUBLIC;
ALTER FUNCTION public.handle_updated_at() SET search_path = pg_catalog;

-- Cover the FK used when loading/deleting option groups by product.
CREATE INDEX IF NOT EXISTS idx_product_option_groups_product_id
  ON public.product_option_groups(product_id);

-- Future objects created by either migration owner must not become public by default.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO service_role;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  GRANT ALL ON TABLES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  GRANT ALL ON SEQUENCES TO service_role;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  GRANT EXECUTE ON FUNCTIONS TO service_role;

COMMIT;
