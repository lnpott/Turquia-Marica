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

1. `PRODUTO.md` — conceito e princípios
2. `ROADMAP.md` — estado real + P1→P4
3. `documentacao/REGISTRO-OPERACIONAL.md` — log obrigatório
4. `AGENTS.md` — regras de agentes

## Estado (19/12/2026)

- `main` em `81bf65e` (+ docs ops #116 em consolidação)
- Production READY no mesmo SHA; smoke unauth OK
- Checkout desativado
- Admin: código + testes OK; **validação autenticada pendente** (token só no Dashboard Vercel)
- Supabase: 11 migrations no repo; RPC/grants já aplicados em sessões anteriores — **não reaplicar sem regressão**
- 18 produtos @ R$ 14,12 (teste)
- Issue #114 aberta

## Regras invioláveis

- Supabase = fonte de verdade de preço e pedido
- Não expor `ADMIN_TOKEN` / service role
- Não inventar dados comerciais
- Não ativar checkout sem aceite da loja
- Registrar tudo no REGISTRO
- Custo adicional objetivo: R$ 0

## Próxima ação

1. Merge da documentação unificada (PR #116)
2. Teste manual autenticado do `/admin` (token no Vercel Dashboard)
3. Registrar resultado no REGISTRO
4. Só então avançar P2 (CRUD admin) / P3 (preços reais)
