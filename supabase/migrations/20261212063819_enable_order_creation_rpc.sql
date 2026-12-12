-- Reabilita execução da RPC create_order apenas para service_role (backend server-side).
-- anon e authenticated permanecem sem acesso.
REVOKE ALL ON FUNCTION public.create_order(jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.create_order(jsonb) TO service_role;

NOTIFY pgrst, 'reload schema';
