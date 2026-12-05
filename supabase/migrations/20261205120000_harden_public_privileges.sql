-- GROK-02: hardening de privilegios, RLS e funções.
-- Baseado na auditoria read-only de 05/12/2026.
-- Aplicar primeiro em branch isolada de staging; nunca diretamente em produção.
-- Preserva grants explícitos de service_role e ownership de postgres.

BEGIN;

-- 1. Remover privilégios de escrita/administração das roles expostas.
-- REVOKE ALL também remove TRUNCATE e MAINTAIN (PostgreSQL 17).
REVOKE ALL PRIVILEGES ON TABLE
  public.categories,
  public.products,
  public.product_option_groups,
  public.product_options,
  public.delivery_zones,
  public.orders,
  public.order_items
FROM anon, authenticated, PUBLIC;

-- 2. Leitura pública apenas do catálogo; pedidos permanecem privados.
GRANT SELECT ON TABLE
  public.categories,
  public.products,
  public.product_option_groups,
  public.product_options,
  public.delivery_zones
TO anon, authenticated;

-- 3. Substituir policies permissivas existentes (USING true).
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
      SELECT 1
      FROM public.categories c
      WHERE c.id = products.category_id
        AND c.status = 'active'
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

-- orders/order_items: sem grants ou policies para anon/authenticated.
-- A escrita permanece exclusivamente no backend/RPC autorizada.

-- 4. Revogar privilégios públicos da sequence de pedidos.
-- Os grants existentes de service_role são preservados.
REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public
FROM anon, authenticated, PUBLIC;

-- 5. Restringir execução das funções.
REVOKE ALL PRIVILEGES ON FUNCTION public.create_order(jsonb)
FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO service_role;

REVOKE ALL PRIVILEGES ON FUNCTION public.handle_updated_at()
FROM PUBLIC, anon, authenticated;

-- Ambas as funções usam somente objetos qualificados ou built-ins de pg_catalog.
-- Search path vazio impede resolução de objetos controlados por usuários.
ALTER FUNCTION public.create_order(jsonb) SET search_path = '';
ALTER FUNCTION public.handle_updated_at() SET search_path = '';

-- 6. Corrigir defaults para todos os roles criadores identificados na auditoria.
-- O escopo é apenas schema public; não altera grants existentes de service_role.
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, PUBLIC;

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON TABLES FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE ALL ON SEQUENCES FROM anon, authenticated, PUBLIC;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public
  REVOKE EXECUTE ON FUNCTIONS FROM anon, authenticated, PUBLIC;

COMMIT;

-- A validação pós-migration está em supabase/scripts/verify_grok_02_hardening.sql.
