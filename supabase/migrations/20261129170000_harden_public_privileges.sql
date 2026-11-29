-- Hardening publico: grants mínimos, policies comerciais e default privileges.
-- Preparada para revisão; não aplicar antes de reconciliar o histórico remoto.
BEGIN;

REVOKE ALL PRIVILEGES ON TABLE public.categories, public.products,
  public.product_option_groups, public.product_options, public.delivery_zones,
  public.orders, public.order_items FROM anon, authenticated, PUBLIC;

GRANT SELECT ON TABLE public.categories, public.products,
  public.product_option_groups, public.product_options, public.delivery_zones TO anon, authenticated;

DROP POLICY IF EXISTS "Permitir leitura publica de categorias ativas" ON public.categories;
CREATE POLICY "Permitir leitura publica de categorias ativas"
  ON public.categories FOR SELECT TO anon, authenticated USING (status = 'active');

DROP POLICY IF EXISTS "Permitir leitura publica de produtos ativos" ON public.products;
CREATE POLICY "Permitir leitura publica de produtos ativos"
  ON public.products FOR SELECT TO anon, authenticated
  USING (status = 'active' AND EXISTS (
    SELECT 1 FROM public.categories c WHERE c.id = products.category_id AND c.status = 'active'
  ));

DROP POLICY IF EXISTS "Permitir leitura publica de grupos de opcionais" ON public.product_option_groups;
CREATE POLICY "Permitir leitura publica de grupos de opcionais"
  ON public.product_option_groups FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.products p JOIN public.categories c ON c.id = p.category_id
    WHERE p.id = product_option_groups.product_id AND p.status = 'active' AND c.status = 'active'
  ));

DROP POLICY IF EXISTS "Permitir leitura publica de itens de opcionais" ON public.product_options;
CREATE POLICY "Permitir leitura publica de itens de opcionais"
  ON public.product_options FOR SELECT TO anon, authenticated
  USING (status = 'active' AND EXISTS (
    SELECT 1 FROM public.product_option_groups g
    JOIN public.products p ON p.id = g.product_id
    JOIN public.categories c ON c.id = p.category_id
    WHERE g.id = product_options.group_id AND p.status = 'active' AND c.status = 'active'
  ));

DROP POLICY IF EXISTS "Permitir leitura publica de zonas de entrega" ON public.delivery_zones;
CREATE POLICY "Permitir leitura publica de zonas de entrega"
  ON public.delivery_zones FOR SELECT TO anon, authenticated USING (active = true);

-- Orders e order_items ficam sem grants/policies para clientes públicos.
-- O acesso privilegiado do backend continua via service_role.

REVOKE ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public FROM anon, authenticated, PUBLIC;
REVOKE ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public FROM anon, authenticated, PUBLIC;
-- Reafirma acesso exclusivo da RPC de pedidos ao papel de serviço.
GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO service_role;

ALTER FUNCTION public.handle_updated_at() SET search_path = public, pg_temp;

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
