-- Order creation must go through the reviewed SECURITY DEFINER RPC only.
-- service_role remains able to read orders and update order status via the admin API.
-- No existing order or catalog data is modified.
REVOKE INSERT ON TABLE public.orders, public.order_items, public.order_item_options FROM service_role;
