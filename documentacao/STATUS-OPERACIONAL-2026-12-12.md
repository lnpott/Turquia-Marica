# Consolidação operacional pós-Gemini — 12/12/2026

## Decisão consolidada de catálogo e preços

- A fonte única e oficial do preço vigente é `public.products.price_cents` no Supabase.
- O painel autenticado `/admin` é o único canal autorizado para alterar preços. A alteração deve persistir no Supabase pelo PATCH administrativo e refletir na vitrine sem novo deploy.
- A vitrine atualiza o catálogo por polling a cada 15 segundos enquanto a aba está visível, ao recuperar foco/visibilidade e após evento emitido pelo painel.
- Não criar preço provisório/aprovado/pendente, múltiplas tabelas de preço ou histórico comercial paralelo.
- A pesquisa de concorrentes de Maricá é somente referência contextual. Não copiar preços automaticamente nem alterar os 18 produtos com base nela.
- Os valores de R$ 14,12 atualmente observados são dados de teste, não preços comerciais aprovados.
- Nenhum preço comercial deve ser alterado sem confirmação do responsável da loja.

## Estado técnico confirmado nesta consolidação

### GitHub
- Repositório: `lnpott/Turquia-Marica`.
- Branch principal: `main`.
- Commit mais recente observado: `ca475dd9971b8e14cf24282cf503dab50b532082`.
- Quality #347: sucesso no commit `ca475dd`.
- PR #105 integrada; PR #104 supersedida e conteúdo documental incorporado à #105.

### Supabase
- Projeto `sxpsewnfgpkppqivzvcc`: `ACTIVE_HEALTHY`.
- Dados preservados na última auditoria: 18 produtos, 5 categorias, 3 zonas de entrega e 1 pedido histórico.
- RLS permanece habilitado e as políticas/grants públicos mantêm pedidos protegidos.
- A única fonte de preço continua sendo `products.price_cents`.
- Risco residual de default privileges associados a `supabase_admin` permanece documentado; a sessão conectada não possui membership administrativo suficiente para corrigi-lo. Não tentar elevação de privilégios.

### Vercel
- Projeto: `turquia-marica`.
- Deployment Production observado: `dpl_Frf1341tNxJBaqfoJTbPD8WBjh3a`, READY, commit `ca475dd9971b8e14cf24282cf503dab50b532082`.
- Alias: `https://turquia-marica.vercel.app`.
- Configuração do projeto atualizada para Node.js `22.x` e região de Serverless Functions `gru1`. O deployment READY observado ainda é o artefato anterior à atualização da região; é necessário confirmar a região efetiva em um deployment posterior, sem provocar build pago ou contornar limites do plano.
- O objeto de configuração consultado confirmou `nodeVersion=22.x`; a região `gru1` foi enviada na atualização do projeto, mas não foi possível confirmá-la no detalhe do deployment publicado.

## O que foi feito nesta consolidação
- Reunidas as decisões de preço único, a pesquisa de mercado e os resultados de auditoria de GitHub, Supabase e Vercel.
- Registrado o deployment Production observado e a configuração de runtime/região enviada ao projeto.
- Mantidas as salvaguardas: sem alteração de preços/produtos/pedidos, sem alteração de migrations ou secrets, sem upgrade de plano e sem ativação de checkout.

## O que não foi comprovado / não foi feito
- Não foi executado PATCH autenticado de preço no painel nesta sessão; portanto, não declarar a edição autenticada e a persistência ponta a ponta como validadas.
- Não foi validado visualmente, em navegador autenticado, o reflexo de uma alteração real na vitrine.
- Não foram confirmados preços oficiais, opcionais, taxas, áreas de entrega, horários ou demais dados comerciais pela loja.
- Não foi criada ordem de teste nem alterado o pedido histórico.
- Não foram lidos nem alterados segredos.
- Não foi corrigido o default ACL residual de `supabase_admin`.
- Não foi comprovada a região efetiva `gru1` no deployment atualmente publicado.

## Próximos passos, na ordem segura

1. Validar o acesso ao `/admin` com credencial fornecida pelo responsável, sem expor ou registrar o token.
2. Em ambiente controlado, fazer PATCH de um valor de teste autorizado, confirmar persistência em `products.price_cents` e confirmar atualização da vitrine. Reverter o valor de teste ao final, também com autorização.
3. Confirmar com a loja preços oficiais, disponibilidade, opcionais, taxas/zonas de entrega, horários e fluxo operacional.
4. Resolver o default ACL de `supabase_admin` somente por via administrativa suportada, com análise de impacto e rollback.
5. Após novo deployment permitido pelo plano, verificar Node 22 e região efetiva das funções, além dos endpoints read-only.
6. Manter checkout desativado até conclusão dos testes integrados e aceite comercial explícito.

## Salvaguardas permanentes

- Não usar a pesquisa de mercado como tabela automática de preços.
- Não alterar os 18 produtos nem os dados históricos sem autorização.
- Não habilitar checkout, RPC de criação de pedido ou INSERT direto em pedidos sem revisão de segurança, testes e aceite comercial.
- Não criar recursos pagos nem fazer upgrade de plano.
- Não declarar painel autenticado, PATCH, persistência ou sincronização visual como validados sem evidência funcional.
