-- feat: histórico de status do pedido + faixas de CEP por zona de entrega
-- Aditiva e reversível. NÃO inventa preços comerciais.
-- Aplicar manualmente no SQL Editor após revisão (não auto-push em produção).

-- 1) CEP no pedido
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_cep TEXT;

-- 2) Faixas de CEP por zona (8 dígitos numéricos, inclusive)
CREATE TABLE IF NOT EXISTS public.delivery_zone_cep_ranges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  zone_id TEXT NOT NULL REFERENCES public.delivery_zones(id) ON UPDATE CASCADE ON DELETE CASCADE,
  cep_start CHAR(8) NOT NULL,
  cep_end CHAR(8) NOT NULL,
  label TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT delivery_zone_cep_ranges_digits_check
    CHECK (cep_start ~ '^[0-9]{8}$' AND cep_end ~ '^[0-9]{8}$'),
  CONSTRAINT delivery_zone_cep_ranges_order_check
    CHECK (cep_start <= cep_end)
);

CREATE INDEX IF NOT EXISTS idx_delivery_zone_cep_ranges_zone_id
  ON public.delivery_zone_cep_ranges(zone_id);
CREATE INDEX IF NOT EXISTS idx_delivery_zone_cep_ranges_start_end
  ON public.delivery_zone_cep_ranges(cep_start, cep_end);

ALTER TABLE public.delivery_zone_cep_ranges ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.delivery_zone_cep_ranges FROM anon, authenticated, PUBLIC;
GRANT SELECT ON TABLE public.delivery_zone_cep_ranges TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.delivery_zone_cep_ranges TO service_role;

DROP POLICY IF EXISTS "Permitir leitura publica de faixas CEP ativas" ON public.delivery_zone_cep_ranges;
CREATE POLICY "Permitir leitura publica de faixas CEP ativas"
  ON public.delivery_zone_cep_ranges FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.delivery_zones z
      WHERE z.id = zone_id AND z.active = true
    )
  );

-- 3) Histórico de cada passo do pedido
CREATE TABLE IF NOT EXISTS public.order_status_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  from_status TEXT,
  to_status TEXT NOT NULL,
  actor TEXT NOT NULL DEFAULT 'system',
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT timezone('utc'::text, now()),
  CONSTRAINT order_status_events_to_status_check
    CHECK (to_status IN ('pending', 'confirmed', 'preparing', 'dispatched', 'delivered', 'cancelled')),
  CONSTRAINT order_status_events_from_status_check
    CHECK (from_status IS NULL OR from_status IN ('pending', 'confirmed', 'preparing', 'dispatched', 'delivered', 'cancelled'))
);

CREATE INDEX IF NOT EXISTS idx_order_status_events_order_id_created
  ON public.order_status_events(order_id, created_at ASC);

ALTER TABLE public.order_status_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.order_status_events FROM anon, authenticated, PUBLIC;
GRANT SELECT, INSERT ON TABLE public.order_status_events TO service_role;

-- 4) Helper: normaliza CEP (somente dígitos, 8 posições)
CREATE OR REPLACE FUNCTION public.normalize_cep(raw text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  digits text;
BEGIN
  digits := regexp_replace(COALESCE(raw, ''), '[^0-9]', '', 'g');
  IF length(digits) = 8 THEN
    RETURN digits;
  END IF;
  RETURN NULL;
END;
$$;

REVOKE ALL ON FUNCTION public.normalize_cep(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.normalize_cep(text) TO service_role;

-- NOTA: a redefinição completa de create_order (resolve por CEP + evento inicial)
-- está em supabase/migrations/20261220210100_create_order_cep_and_events.sql
