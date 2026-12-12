-- Disable public order creation until commercial prices, options and delivery rules are approved.
-- This is a reversible operational safeguard; no order or catalog data is modified.
REVOKE EXECUTE ON FUNCTION public.create_order(jsonb) FROM service_role;

COMMENT ON FUNCTION public.create_order(jsonb) IS
  'Order creation is temporarily disabled until the store confirms commercial prices, options and operating rules. Re-enable only through a reviewed migration after explicit approval.';
