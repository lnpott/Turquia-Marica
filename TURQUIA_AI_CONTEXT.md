# TURQUIA_AI_CONTEXT.md — Handoff para agentes

> Leia este arquivo primeiro. Depois `PRODUTO.md` e `ROADMAP.md`.
> Atualizado em: 20/12/2026.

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

## Estado (20/12/2026)

- `main` = Production = `34c660e` (PR #118 integrada; deployment `turquia-marica-pghftv4xn-lnpotts-projects.vercel.app` Ready)
- Smoke unauth OK (`/api/health` 200, `/api/ready` 200, `/api/admin` 401, `/api/orders` 405); checkout desligado em Production
- Admin: código + build OK (inclui botão WhatsApp por pedido); **validação autenticada com `ADMIN_TOKEN` pendente**
- Supabase: 11 migrations; RPC/grants já aplicados — **não reaplicar sem regressão**
- 18 produtos @ R$ 14,12 (teste)

## Regras invioláveis

- Supabase = fonte de verdade de preço e pedido
- Não expor `ADMIN_TOKEN` / service role
- Não inventar dados comerciais
- Não ativar checkout sem aceite da loja
- Registrar tudo no REGISTRO
- Custo adicional objetivo: R$ 0

## Próxima ação

1. Teste manual autenticado `/admin` (com `ADMIN_TOKEN`: `PATCH` de preço, status de pedido e botão WhatsApp)
2. Registrar resultado em `documentacao/REGISTRO-OPERACIONAL.md` → depois P2/P3
