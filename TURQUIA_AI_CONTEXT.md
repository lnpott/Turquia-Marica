# TURQUIA_AI_CONTEXT.md — Handoff para agentes

> Leia este arquivo primeiro. Depois leia `PRODUTO.md` e `ROADMAP.md`.
> Atualizado em: 12/12/2026.

## O que é este projeto

Turquia Lanches — site institucional + catálogo + pedidos da loja em Parque Nanci, Maricá/RJ.

- Produção: https://turquia-marica.vercel.app/
- GitHub: `lnpott/Turquia-Marica`
- Vercel: `turquia-marica`
- Supabase: `turquia-lanches` (`sxpsewnfgpkppqivzvcc`, `sa-east-1`)

## Documentos oficiais (leia nesta ordem)

1. **`PRODUTO.md`** — conceito, princípios invioláveis e escopo
2. **`ROADMAP.md`** — estado atual real + plano ordenado (P1 → P4)
3. **`documentacao/REGISTRO-OPERACIONAL.md`** — log de tudo que aconteceu (obrigatório)
4. **`AGENTS.md`** — regras de comportamento para agentes

Qualquer outro arquivo em `documentacao/` é apoio ou histórico. Em caso de conflito, prevalecem os quatro acima.

## Estado resumido (12/12/2026)

- `main` em `18abba2` (PRs #111 e #113 integradas)
- Production READY no mesmo commit, região `gru1`
- Checkout desativado de propósito
- Painel admin estabilizado no código, mas **ainda sem validação ponta a ponta com gravação real**
- 18 produtos com preço de teste R$ 14,12 (não comercial)
- Issue aberta: #114 (Admin Fase 2)

## Regras que não se negociam

- Supabase é a única fonte de verdade de preço e pedido
- Preço só muda pelo `/admin` autenticado
- Não inventar dados comerciais
- Não ativar checkout sem aceite explícito da loja
- Não expor `SUPABASE_SERVICE_ROLE_KEY` nem `ADMIN_TOKEN`
- Tudo que for feito (mesmo sem PR/commit) deve ser registrado no `REGISTRO-OPERACIONAL.md`
- Custo adicional objetivo: R$ 0

## Próxima ação

Executar o **P1 da issue #114** (validação real controlada do admin) e registrar o resultado.

Não declare nada “pronto” sem evidência. Diferencie sempre: implementado no código × aplicado no serviço × validado por teste × confirmado pela loja.
