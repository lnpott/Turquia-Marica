# TURQUIA_AI_CONTEXT.md — Handoff para agentes

> Leia este arquivo primeiro. Depois `PRODUTO.md` e `ROADMAP.md`.
> Atualizado em: 19/12/2026.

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

## Estado (19/12/2026)

- `main` = Production = `84fd35d` (docs #116; admin código desde #113)
- Smoke unauth OK; checkout desligado
- Admin: código + testes OK; **validação autenticada pendente**
- Supabase: 11 migrations; RPC/grants já aplicados — **não reaplicar sem regressão**
- 18 produtos @ R$ 14,12 (teste)
- Issue #114 aberta; PR #117 docs REGISTRO

## Regras invioláveis

- Supabase = fonte de verdade de preço e pedido
- Não expor `ADMIN_TOKEN` / service role
- Não inventar dados comerciais
- Não ativar checkout sem aceite da loja
- Registrar tudo no REGISTRO
- Custo adicional objetivo: R$ 0

## Próxima ação

1. Merge #117 (REGISTRO unificado) quando CI verde
2. Teste manual autenticado `/admin` (token no Vercel Dashboard)
3. Registrar resultado → depois P2/P3
