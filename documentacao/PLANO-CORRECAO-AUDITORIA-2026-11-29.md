# Plano de correção — auditoria de pedidos (29/11/2026)

## Objetivo

Restabelecer o POST `/api/orders` sem comprometer o catálogo, a segurança administrativa ou a integridade do histórico de migrations. Pedido só deve ser considerado concluído depois de persistido em `orders` e `order_items`; WhatsApp permanece posterior à gravação.

## Evidências verificadas nesta execução

- Produção Vercel ligada à `main`, deployment `READY`, commit de referência `1393604`.
- Supabase `sxpsewnfgpkppqivzvcc` ativo, Postgres 17.
- RPC `public.create_order(jsonb)` existe, é `SECURITY DEFINER`, fixa `search_path=public` e concede EXECUTE somente a `service_role`.
- `orders` e `order_items` continuam vazias; `product_options` também está vazia.
- `api/admin.js` sanitizava BOM e espaços das variáveis de ambiente; `api/orders.js` não fazia essa sanitização.
- Vercel tem `SUPABASE_SERVICE_ROLE_KEY` configurada separadamente para Production, Preview e Development. Os valores não foram descriptografados nem expostos.
- Não foi possível confirmar BOM na chave: a hipótese permanece em aberto. Os logs de runtime consultados no intervalo recente não retornaram registros; isso não prova que a causa seja a chave.
- Histórico remoto de migrations diverge dos nomes/versões locais. Não executar `db push`, reaplicar migrations antigas ou usar `repair` antes de reconciliar os dois históricos.
- Advisor de segurança: `public.handle_updated_at()` está sem `search_path` fixo (`proconfig = null`). Os avisos de RLS sem policy em `orders` e `order_items` são compatíveis com o desenho atual de acesso exclusivo por service role/RPC.
- Advisor de performance: faltam índices cobrindo FKs em `product_option_groups.product_id` e `product_options.group_id`. Há também avisos INFO de índices ainda não utilizados, que não devem ser removidos sem evidência de carga.
- `tabua` (Tábua Mista) está em 2211 centavos. Não alterar até confirmação comercial.

## Etapas de correção

### Etapa 1 — blindar a leitura das variáveis e melhorar diagnóstico (em PR)

1. Centralizar `cleanEnv`, removendo BOM inicial e espaços periféricos.
2. Usar a mesma função em `api/orders.js` e `api/admin.js`.
3. Tratar exceções lançadas pelo cliente Supabase, além de erros retornados pela RPC.
4. Classificar URL Supabase malformada e falha de header/BOM como `SERVER_CONFIG`; falha de rede como `SUPABASE_UNREACHABLE`, sem retornar segredo, header, URL ou payload em logs.
5. Cobrir a sanitização com teste unitário.
6. Alinhar os testes E2E com o fallback local documentado: os nove produtos podem ser exibidos apenas com aviso explícito de preços de referência, não como preços comerciais confirmados.
7. Validar lint, testes e build no CI/preview antes de integrar.

### Etapa 2 — validar o caminho de ponta a ponta

1. Publicar a correção em Preview.
2. Conferir as variáveis de ambiente por presença, escopo e tipo, sem descriptografar nem imprimir valores.
3. Fazer um pedido de teste identificável, com chave de idempotência única.
4. Exigir HTTP 201 na primeira chamada e HTTP 200 com `replay=true` na repetição da mesma chave.
5. Confirmar uma linha em `orders` e os itens correspondentes em `order_items`, com total calculado no banco.
6. Confirmar que nenhum WhatsApp é aberto/enviado antes da persistência.
7. Só então promover para produção e repetir a validação com autorização operacional da loja.

### Etapa 3 — corrigir credenciais administrativas

1. Substituir `ADMIN_TOKEN` por segredo aleatório forte, sem reutilização.
2. Entregar o novo token por canal seguro ao responsável e confirmar acesso ao painel.
3. Revogar o valor anterior e redeployar Production/Preview.
4. Não colocar o token em GitHub, código-fonte, logs ou documentação versionada.

### Etapa 4 — reconciliar migrations antes de qualquer deploy de banco

1. Comparar `supabase migration list` local e remoto e revisar os SQLs correspondentes.
2. Identificar por que a RPC remota está registrada como `20261122220703`, os grants como `20261128055419`, e a correção de search_path como `20261122220715`, enquanto os nomes locais são diferentes.
3. Recuperar/registrar no repositório a migration que fixa o search_path, preservando o histórico real.
4. Resolver a divergência com `migration repair` somente depois de validar equivalência de conteúdo e status; nunca aplicar novamente a RPC ou grants por tentativa.
5. Criar migration nova para fixar `search_path=public` em `public.handle_updated_at()` e índices para as FKs, depois de revisar o schema e o plano de execução.
6. Validar novamente advisors após a migration.

### Etapa 5 — decisões comerciais e catálogo

1. Confirmar com a loja se Tábua Mista deve custar R$ 22,11 ou outro valor. Não sobrescrever antes da confirmação.
2. Cadastrar adicionais/opcionais apenas após receber nomes, preços e quais produtos/grupos os aceitam.
3. Confirmar fotos oficiais e revisar as nove imagens provisórias e os nove produtos sem `image_url`.
4. Manter a categoria `bebidas` em construção até haver conteúdo comercial aprovado.
5. Não publicar como definitivo preço, foto, zona ou prazo sem confirmação.

### Etapa 6 — higiene e lançamento

1. Revisar e remover notebooks temporários de auditoria somente após confirmar que não contêm material que precise ser preservado.
2. Validar painel administrativo, fluxo de pedido, idempotência, cálculo de entrega, estados do pedido e experiência mobile.
3. Confirmar domínio, contatos, horários, iFood e informações institucionais.
4. Assinar checklist de lançamento após os testes de produção.

## Alterações realizadas nesta branch

- Adicionado `api/lib/cleanEnv.js`.
- `api/orders.js` passou a sanitizar URL/chave, tratar exceções de rede/configuração e classificar URLs Supabase malformadas como `SERVER_CONFIG`.
- `api/admin.js` passou a reutilizar o sanitizador.
- Adicionado teste unitário para BOM, espaços e valores não-string.
- Atualizado o teste E2E de cardápio para validar o aviso de preços de referência e os nove produtos do fallback local, em desktop e mobile.

## Ainda não executado

- Nenhuma chave do Supabase foi descriptografada, alterada ou exposta.
- `ADMIN_TOKEN` foi rotacionado na Vercel para um valor aleatório forte, com escopo Production/Preview/Development. A nova credencial entra em vigor nas próximas implantações; o valor não foi gravado no repositório.
- Nenhum pedido de teste foi gravado.
- Nenhuma migration foi aplicada/repairada no banco.
- Nenhum preço de produto foi alterado.
- Nenhum deployment de produção foi promovido.
