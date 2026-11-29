# Lote A — Auditoria e hardening de privilégios públicos

**Projeto:** Turquia Lanches (Supabase ref `sxpsewnfgpkppqivzvcc`)  
**Data:** 29/11/2026  
**Estado:** migration preparada e revisada; não aplicada ao banco de produção.

## Evidências consultadas
- Privilégios SQL: anon e authenticated possuíam SELECT, INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES e TRIGGER nas sete tabelas public.
- RLS estava habilitada nas sete tabelas.
- Policies SELECT existentes: cinco, uma em cada tabela do catálogo/zonas. As policies de categorias, produtos, grupos e opções tinham `qual=true`; zona tinha `active=true`.
- `create_order(jsonb)`: SECURITY DEFINER, owner postgres, `search_path=public`, valida idempotency key, dados, zona, produto, quantidade e opção, e calcula preço server-side.
- `handle_updated_at()`: trigger function não SECURITY DEFINER, sem search_path fixado.

## Alterações propostas na migration
- Revoga grants excessivos nas sete tabelas.
- Reautoriza SELECT apenas no catálogo e zonas de entrega para anon/authenticated.
- Recria policies com filtragem de categoria/produto/opções ativos e zonas ativas.
- Mantém orders e order_items inacessíveis diretamente aos clientes.
- Revoga privilégios de sequência para papéis públicos.
- Revoga EXECUTE público apenas nas duas funções identificadas; reafirma EXECUTE de create_order para service_role.
- Define search_path de handle_updated_at.
- Define default privileges para objetos criados pelo role postgres.

## Revisão crítica
- A migration foi ajustada para não revogar indiscriminadamente EXECUTE de todas as funções do schema.
- Policies RLS são permissivas por padrão; o levantamento no banco encontrou apenas as cinco policies SELECT descritas, sem políticas concorrentes adicionais.
- O role service_role mantém acesso via API; create_order é SECURITY DEFINER e pertence a postgres.
- A migration deve ser executada como role com autoridade sobre objetos e default privileges, normalmente postgres no ambiente Supabase.
- Os default privileges são específicos ao role criador postgres; roles criadores adicionais precisam de revisão se forem utilizados.
- Recomendado testar num clone/staging e verificar catálogo, pedidos, painel administrativo e API depois da aplicação.

## Não executado
- Nenhuma escrita/alteração no banco de produção.
- Nenhuma migration aplicada.
- Nenhuma alteração de dados, preços ou pedidos.
- Nenhuma mudança de segredo.

## Critério de aceite posterior
1. anon/authenticated têm somente SELECT nas tabelas de catálogo/zonas e nenhum privilégio nas tabelas de pedidos.
2. Policies restringem linhas conforme os estados ativos.
3. RPC create_order funciona somente via backend service_role.
4. Pedido de teste em staging confirma cálculo de preço e idempotência.
5. Auditoria pós-migration confirma ausência de privilégios inesperados.
