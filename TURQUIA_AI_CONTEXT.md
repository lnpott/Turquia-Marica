# TURQUIA_AI_CONTEXT.md — Handoff canônico para agentes

> Leia este arquivo primeiro. Depois leia PRODUTO.md, ROADMAP.md, documentacao/TURQUIA-ALIGNMENT.md, documentacao/REGISTRO-OPERACIONAL.md e AGENTS.md.  
> Atualizado em: 13/12/2026 (BRT).

## Projeto

- Produto: Turquia Lanches, site institucional, catálogo e pedidos.
- Produção: https://turquia-marica.vercel.app/
- GitHub: lnpott/Turquia-Marica
- Vercel: turquia-marica
- Supabase: turquia-lanches, ref sxpsewnfgpkppqivzvcc, sa-east-1.

## Estado técnico revalidado

- GitHub main: 81bf65e80b96d43e8f70e0e32d1161db3941d4a9; PR #115 integrada.
- Vercel Production: dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy, READY no mesmo commit; Node 22.x; região gru1.
- Supabase: ACTIVE_HEALTHY, PostgreSQL 17.12.
- Migrations: 11/11 arquivos locais correspondem ao ledger remoto.
- Dados: 18 produtos, 5 categorias, 3 zonas, 1 pedido histórico; todos os produtos estão em 1412 centavos (R$ 14,12), valor de teste.
- Checkout Production: VITE_CHECKOUT_ENABLED=false e CHECKOUT_ENABLED=false.
- Issue #114 permanece aberta e deve seguir a ordem de gates do TURQUIA ALIGNMENT.

## Bloqueios prioritários

1. Default ACL de supabase_admin ainda concede privilégios amplos para objetos futuros em public; a sessão atual não pode administrar essa role.
2. service_role ainda possui DELETE e TRUNCATE nas três tabelas de pedidos. Não revogar sem análise de dependências, plano reversível e testes.
3. Isolamento do Supabase Preview não comprovado. Não criar pedidos de teste.
4. Admin atual não é CRUD completo: suporta GET, PATCH de preço/status de produto e PATCH de status de pedido; lista até 50 pedidos.
5. Dados comerciais e aceite da loja ainda pendentes.

## Regras invioláveis

- Supabase é a fonte única de preço e pedido.
- products.price_cents é a fonte única de preço.
- Preço de R$ 14,12 é teste, não comercial.
- Não ativar checkout sem testes completos e aceite explícito da loja.
- Não alterar pedido, preço ou configuração comercial sem autorização específica.
- Não expor SUPABASE_SERVICE_ROLE_KEY, ADMIN_TOKEN ou outros segredos.
- Não tentar assumir supabase_admin nem contornar privilégios.
- Não fazer reset, drop, truncate ou repair especulativo de migrations.
- Custo adicional objetivo: R$ 0.
- Registrar tudo, inclusive o que não foi executado, em documentacao/REGISTRO-OPERACIONAL.md.

## Próxima ação

Executar P0 do TURQUIA ALIGNMENT. Depois, realizar P1 de validação autenticada do admin somente em ambiente isolado e autorizado. Não fazer PATCH de teste em Production por padrão.

Diferencie sempre: implementado no código × aplicado no serviço × validado por teste × aprovado pela loja.
