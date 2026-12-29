-- Adiciona coluna de entregador nos pedidos
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS driver_name text;

COMMENT ON COLUMN public.orders.driver_name IS 'Nome do entregador que saiu com o pedido (preenchido no Admin ao marcar Saiu para entrega)';
