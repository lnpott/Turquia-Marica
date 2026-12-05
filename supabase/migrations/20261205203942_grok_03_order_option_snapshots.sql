-- GROK-03: snapshots de opcionais em pedidos e validacao de limites de selecao.
-- Aplicada no projeto Supabase turquia-lanches em 05/12/2026.
-- A migration e aditiva: preserva tabelas, registros, precos e pedidos existentes.

CREATE TABLE IF NOT EXISTS public.order_item_options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_item_id uuid NOT NULL REFERENCES public.order_items(id) ON DELETE CASCADE,
  option_id text,
  option_name text NOT NULL,
  unit_price_cents integer NOT NULL CHECK (unit_price_cents >= 0),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  total_price_cents integer NOT NULL CHECK (total_price_cents >= 0),
  created_at timestamptz NOT NULL DEFAULT timezone('utc'::text, now())
);

CREATE INDEX IF NOT EXISTS idx_order_item_options_order_item_id
  ON public.order_item_options(order_item_id);
CREATE UNIQUE INDEX IF NOT EXISTS order_item_options_item_option_uidx
  ON public.order_item_options(order_item_id, option_id)
  WHERE option_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_product_options_group_id
  ON public.product_options(group_id);

DO $migration$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'product_option_groups_selection_bounds_check'
      AND conrelid = 'public.product_option_groups'::regclass
  ) THEN
    ALTER TABLE public.product_option_groups
      ADD CONSTRAINT product_option_groups_selection_bounds_check
      CHECK (min_selection >= 0 AND max_selection >= 1 AND min_selection <= max_selection);
  END IF;
END
$migration$;

ALTER TABLE public.order_item_options ENABLE ROW LEVEL SECURITY;
REVOKE ALL PRIVILEGES ON TABLE public.order_item_options FROM anon, authenticated, PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.order_item_options TO service_role;

CREATE OR REPLACE FUNCTION public.create_order(payload jsonb)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE
  v_key text;
  v_existing public.orders%ROWTYPE;
  v_zone public.delivery_zones%ROWTYPE;
  v_item jsonb;
  v_product public.products%ROWTYPE;
  v_qty integer;
  v_qty_numeric numeric;
  v_option_ids jsonb;
  v_option_sum integer;
  v_line integer;
  v_subtotal integer := 0;
  v_snapshots jsonb := '[]'::jsonb;
  v_option_snapshots jsonb;
  v_order public.orders%ROWTYPE;
  v_name text;
  v_phone text;
  v_address text;
  v_reference text;
  v_payment text;
  v_items jsonb;
  v_selected_count integer;
  v_valid_count integer;
  v_group record;
  v_group_selected_count integer;
  v_item_snapshot jsonb;
  v_order_item_id uuid;
  v_option_snapshot jsonb;
BEGIN
  IF payload IS NULL OR jsonb_typeof(payload) <> 'object' THEN
    RAISE EXCEPTION 'INVALID_ORDER_PAYLOAD' USING ERRCODE = '22023';
  END IF;

  v_key := NULLIF(trim(payload->>'idempotencyKey'), '');
  IF v_key IS NULL OR length(v_key) < 8 OR length(v_key) > 80 THEN
    RAISE EXCEPTION 'INVALID_IDEMPOTENCY_KEY' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_existing FROM public.orders WHERE idempotency_key = v_key;
  IF FOUND THEN
    RETURN jsonb_build_object(
      'replay', true,
      'orderId', v_existing.id,
      'orderNumber', v_existing.order_number,
      'subtotalCents', v_existing.subtotal_cents,
      'deliveryFeeCents', v_existing.delivery_fee_cents,
      'totalCents', v_existing.total_cents,
      'createdAt', v_existing.created_at,
      'items', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'product_id', oi.product_id,
          'product_name', oi.product_name,
          'unit_price_cents', oi.unit_price_cents,
          'quantity', oi.quantity,
          'total_price_cents', oi.total_price_cents,
          'selected_options', COALESCE(oi.selected_options, '[]'::jsonb),
          'option_snapshots', COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
              'option_id', oio.option_id,
              'option_name', oio.option_name,
              'unit_price_cents', oio.unit_price_cents,
              'quantity', oio.quantity,
              'total_price_cents', oio.total_price_cents
            ) ORDER BY oio.created_at, oio.id)
            FROM public.order_item_options oio
            WHERE oio.order_item_id = oi.id
          ), '[]'::jsonb)
        ) ORDER BY oi.created_at, oi.id)
        FROM public.order_items oi
        WHERE oi.order_id = v_existing.id
      ), '[]'::jsonb)
    );
  END IF;

  v_name := NULLIF(trim(payload->>'customerName'), '');
  v_phone := NULLIF(trim(payload->>'customerPhone'), '');
  v_address := NULLIF(trim(payload->>'deliveryAddress'), '');
  v_reference := NULLIF(trim(payload->>'deliveryReference'), '');
  v_payment := payload->>'paymentMethod';
  v_items := payload->'items';

  IF v_name IS NULL OR length(v_name) < 2 OR length(v_name) > 120
     OR v_phone IS NULL OR length(v_phone) < 8 OR length(v_phone) > 20
     OR v_address IS NULL OR length(v_address) < 5 OR length(v_address) > 240
     OR v_reference IS NULL OR length(v_reference) < 2 OR length(v_reference) > 160 THEN
    RAISE EXCEPTION 'MISSING_CUSTOMER_FIELDS' USING ERRCODE = '22023';
  END IF;

  IF v_payment IS NULL OR v_payment NOT IN ('card_delivery', 'cash_delivery', 'pix_delivery') THEN
    RAISE EXCEPTION 'INVALID_PAYMENT_METHOD' USING ERRCODE = '22023';
  END IF;

  IF v_items IS NULL OR jsonb_typeof(v_items) <> 'array'
     OR jsonb_array_length(v_items) < 1 OR jsonb_array_length(v_items) > 30 THEN
    RAISE EXCEPTION 'EMPTY_CART' USING ERRCODE = '22023';
  END IF;

  SELECT * INTO v_zone
  FROM public.delivery_zones
  WHERE id = payload->>'zoneId' AND active = true;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'DELIVERY_ZONE_UNAVAILABLE' USING ERRCODE = '22023';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_items)
  LOOP
    IF jsonb_typeof(v_item) <> 'object' THEN
      RAISE EXCEPTION 'INVALID_ORDER_ITEM' USING ERRCODE = '22023';
    END IF;

    v_qty_numeric := NULLIF(v_item->>'quantity', '')::numeric;
    IF v_qty_numeric IS NULL OR v_qty_numeric <> trunc(v_qty_numeric)
       OR v_qty_numeric < 1 OR v_qty_numeric > 20 THEN
      RAISE EXCEPTION 'INVALID_QUANTITY' USING ERRCODE = '22023';
    END IF;
    v_qty := v_qty_numeric::integer;

    SELECT * INTO v_product
    FROM public.products
    WHERE id = v_item->>'productId' AND status = 'active';
    IF NOT FOUND THEN
      RAISE EXCEPTION 'PRODUCT_UNAVAILABLE' USING ERRCODE = '22023';
    END IF;

    v_option_ids := COALESCE(v_item->'optionIds', '[]'::jsonb);
    IF jsonb_typeof(v_option_ids) <> 'array' THEN
      RAISE EXCEPTION 'INVALID_OPTIONS' USING ERRCODE = '22023';
    END IF;

    IF EXISTS (
      SELECT 1 FROM jsonb_array_elements(v_option_ids) AS e(value)
      WHERE jsonb_typeof(e.value) <> 'string'
    ) THEN
      RAISE EXCEPTION 'INVALID_OPTIONS' USING ERRCODE = '22023';
    END IF;

    SELECT count(*), count(DISTINCT value)
    INTO v_selected_count, v_valid_count
    FROM jsonb_array_elements_text(v_option_ids) AS e(value);

    IF v_selected_count <> v_valid_count THEN
      RAISE EXCEPTION 'DUPLICATE_OPTIONS' USING ERRCODE = '22023';
    END IF;

    SELECT COALESCE(
      jsonb_agg(jsonb_build_object(
        'option_id', o.id,
        'option_name', o.name,
        'unit_price_cents', o.price_cents
      ) ORDER BY o.id),
      '[]'::jsonb
    )
    INTO v_option_snapshots
    FROM public.product_options o
    JOIN public.product_option_groups g ON g.id = o.group_id
    WHERE g.product_id = v_product.id
      AND o.status = 'active'
      AND o.id IN (SELECT jsonb_array_elements_text(v_option_ids));

    v_valid_count := jsonb_array_length(v_option_snapshots);
    IF v_valid_count <> v_selected_count THEN
      RAISE EXCEPTION 'OPTION_UNAVAILABLE' USING ERRCODE = '22023';
    END IF;

    FOR v_group IN
      SELECT g.id, g.min_selection, g.max_selection
      FROM public.product_option_groups g
      WHERE g.product_id = v_product.id
    LOOP
      SELECT count(*) INTO v_group_selected_count
      FROM public.product_options o
      WHERE o.group_id = v_group.id
        AND o.status = 'active'
        AND o.id IN (SELECT jsonb_array_elements_text(v_option_ids));

      IF v_group_selected_count < v_group.min_selection
         OR v_group_selected_count > v_group.max_selection THEN
        RAISE EXCEPTION 'OPTION_SELECTION_LIMIT' USING ERRCODE = '22023';
      END IF;
    END LOOP;

    SELECT COALESCE(sum((value->>'unit_price_cents')::integer), 0)
    INTO v_option_sum
    FROM jsonb_array_elements(v_option_snapshots);

    v_line := (v_product.price_cents + v_option_sum) * v_qty;
    v_subtotal := v_subtotal + v_line;

    v_snapshots := v_snapshots || jsonb_build_array(jsonb_build_object(
      'product_id', v_product.id,
      'product_name', v_product.name,
      'unit_price_cents', v_product.price_cents,
      'quantity', v_qty,
      'total_price_cents', v_line,
      'selected_options', v_option_ids,
      'option_snapshots', v_option_snapshots
    ));
  END LOOP;

  INSERT INTO public.orders (
    customer_name, customer_phone, delivery_address, delivery_reference,
    delivery_radius_km, delivery_fee_cents, subtotal_cents, total_cents,
    payment_method, payment_change_for, notes, status, idempotency_key
  ) VALUES (
    v_name, v_phone, v_address, v_reference,
    v_zone.max_radius_km, v_zone.fee_cents, v_subtotal, v_subtotal + v_zone.fee_cents,
    v_payment, NULLIF(trim(COALESCE(payload->>'paymentChangeFor', '')), ''),
    NULLIF(trim(COALESCE(payload->>'notes', '')), ''),
    'pending', v_key
  )
  RETURNING * INTO v_order;

  FOR v_item_snapshot IN SELECT value FROM jsonb_array_elements(v_snapshots)
  LOOP
    INSERT INTO public.order_items (
      order_id, product_id, product_name, unit_price_cents, quantity,
      total_price_cents, selected_options
    ) VALUES (
      v_order.id,
      v_item_snapshot->>'product_id',
      v_item_snapshot->>'product_name',
      (v_item_snapshot->>'unit_price_cents')::integer,
      (v_item_snapshot->>'quantity')::integer,
      (v_item_snapshot->>'total_price_cents')::integer,
      COALESCE(v_item_snapshot->'selected_options', '[]'::jsonb)
    )
    RETURNING id INTO v_order_item_id;

    FOR v_option_snapshot IN
      SELECT value FROM jsonb_array_elements(
        COALESCE(v_item_snapshot->'option_snapshots', '[]'::jsonb)
      )
    LOOP
      INSERT INTO public.order_item_options (
        order_item_id, option_id, option_name, unit_price_cents, quantity, total_price_cents
      ) VALUES (
        v_order_item_id,
        v_option_snapshot->>'option_id',
        v_option_snapshot->>'option_name',
        (v_option_snapshot->>'unit_price_cents')::integer,
        (v_item_snapshot->>'quantity')::integer,
        (v_option_snapshot->>'unit_price_cents')::integer * (v_item_snapshot->>'quantity')::integer
      );
    END LOOP;
  END LOOP;

  RETURN jsonb_build_object(
    'replay', false,
    'orderId', v_order.id,
    'orderNumber', v_order.order_number,
    'subtotalCents', v_order.subtotal_cents,
    'deliveryFeeCents', v_order.delivery_fee_cents,
    'totalCents', v_order.total_cents,
    'createdAt', v_order.created_at,
    'items', v_snapshots
  );

EXCEPTION
  WHEN unique_violation THEN
    SELECT * INTO v_existing FROM public.orders WHERE idempotency_key = v_key;
    IF NOT FOUND THEN
      RAISE;
    END IF;
    RETURN jsonb_build_object(
      'replay', true,
      'orderId', v_existing.id,
      'orderNumber', v_existing.order_number,
      'subtotalCents', v_existing.subtotal_cents,
      'deliveryFeeCents', v_existing.delivery_fee_cents,
      'totalCents', v_existing.total_cents,
      'createdAt', v_existing.created_at,
      'items', COALESCE((
        SELECT jsonb_agg(jsonb_build_object(
          'product_id', oi.product_id,
          'product_name', oi.product_name,
          'unit_price_cents', oi.unit_price_cents,
          'quantity', oi.quantity,
          'total_price_cents', oi.total_price_cents,
          'selected_options', COALESCE(oi.selected_options, '[]'::jsonb),
          'option_snapshots', COALESCE((
            SELECT jsonb_agg(jsonb_build_object(
              'option_id', oio.option_id,
              'option_name', oio.option_name,
              'unit_price_cents', oio.unit_price_cents,
              'quantity', oio.quantity,
              'total_price_cents', oio.total_price_cents
            ) ORDER BY oio.created_at, oio.id)
            FROM public.order_item_options oio
            WHERE oio.order_item_id = oi.id
          ), '[]'::jsonb)
        ) ORDER BY oi.created_at, oi.id)
        FROM public.order_items oi
        WHERE oi.order_id = v_existing.id
      ), '[]'::jsonb)
    );
END;
$function$;

REVOKE ALL PRIVILEGES ON FUNCTION public.create_order(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO service_role;
