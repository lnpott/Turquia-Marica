# TURQUIA_AI_CONTEXT.md — Handoff para agentes

> Leia este arquivo primeiro. Depois `PRODUTO.md` e `ROADMAP.md`.
> Atualizado em: 25/12/2026.

## Projeto

Turquia Lanches — site institucional + catálogo + pedidos (Parque Nanci, Maricá/RJ).

- Produção: https://turquia-marica.vercel.app/
- GitHub: `lnpott/Turquia-Marica`
- Vercel: `turquia-marica`
- Supabase: `sxpsewnfgpkppqivzvcc` (`sa-east-1`)

## Documentos oficiais (ordem)

1. `PRODUTO.md`
2. `ROADMAP.md`
3. `documentacao/REGISTRO-OPERACIONAL.md`
4. `AGENTS.md`

## Estado (25/12/2026)

- `main` = Production = `b2eacf5` (PRs #118, #119 e #120 integradas; deployment READY em gru1)
- Smoke unauth histórico OK (`/api/health` 200, `/api/ready` 200 com checkoutEnabled=false, `/api/admin` 401)
- Admin: painel ampliado no código e em produção (produtos, opcionais, zonas, pedidos com transições validadas, botões WhatsApp). **Validação autenticada completa com `ADMIN_TOKEN` ainda pendente**
- Supabase: ACTIVE_HEALTHY, 11 migrations; RPC/grants já aplicados — **não reaplicar sem regressão**
- Dados: 18 produtos @ R$ 14,12 (teste); opcionais = 0 registros; 1 pedido histórico

## Regras invioláveis

- Supabase = fonte de verdade de preço e pedido
- Não expor `ADMIN_TOKEN` / service role
- Não inventar dados comerciais
- Não ativar checkout sem aceite da loja
- Registrar tudo no REGISTRO
- Custo adicional objetivo: R$ 0

## Próxima ação

1. Teste manual autenticado completo no `/admin` (login, CRUD de produtos/opcionais/zonas, status de pedidos com transições, botão WhatsApp, logout/token inválido)
2. Registrar resultado e evidências em `documentacao/REGISTRO-OPERACIONAL.md` (sem segredos)
3. Só então dados comerciais reais + testes Preview e2e
