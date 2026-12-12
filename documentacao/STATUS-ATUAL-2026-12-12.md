# Status Atual Consolidado — Turquia Lanches

**Data:** 12/12/2026 (BRT)  
**Branch `main`:** `1060a97`  
**Objetivo:** Documento único de referência rápida com o estado técnico, infraestrutura, o que está pronto e o que falta para lançamento.

---

## 1. O que está pronto

- **Frontend e fluxo de pedidos:** Catálogo remoto (`useCatalog`), sacola (`CartContext`), checkout (`CheckoutPage.jsx`), confirmação pós-persistência (`OrderConfirmedPage.jsx`) e painel `/admin` (`AdminPage.jsx`).
- **WhatsApp parametrizado:** `src/services/whatsappOrder.js` usa `VITE_WHATSAPP_PHONE` com fallback oficial `5521964699374`.
  - **Preview Vercel:** configurado com `VITE_WHATSAPP_PHONE=5521990823834`, `VITE_CHECKOUT_ENABLED=true`, `CHECKOUT_ENABLED=true`.
  - **Production Vercel:** protegido (`VITE_CHECKOUT_ENABLED=false`, `CHECKOUT_ENABLED=false`) e usando o número corporativo oficial.
- **Banco de dados (Supabase `turquia-lanches`, `sxpsewnfgpkppqivzvcc`):** `ACTIVE_HEALTHY`, PostgreSQL `17.12.0.000`, 10 migrations alinhadas, RLS ativo nas 8 tabelas, `create_order(jsonb)` reabilitada para `service_role` (`20261212063819_enable_order_creation_rpc.sql`).
- **Qualidade e build:** `npm run lint` (0 erros), `npm run build` (`vite build && npm run audit:demo-leak`) aprovado, 0 PRs abertas no GitHub.

---

## 2. O que falta (externo / operacional)

1. **Cota diária da Vercel (`api-deployments-free-per-day`, 24h):** aguardar liberação para publicar a `main` atual em Production e gerar novo Preview.
2. **Testes integrados em Preview (P2):** realizar pedido de teste completo (Supabase + WhatsApp `5521990823834`) e validar `PATCH` de preço no `/admin`.
3. **Dados comerciais (P3):** atualizar os preços oficiais pelo `/admin` (saindo de R$ 14,12) e confirmar entrega, pagamento, horários e WhatsApp corporativo (`5521964699374`).
4. **Liberação em Production (P5):** ativar `VITE_CHECKOUT_ENABLED=true` e `CHECKOUT_ENABLED=true` em Production e assinar `documentacao/CHECKLIST-LANCAMENTO.md`.

---

## 3. Alternativas para visualizar/testar sem depender da cota da Vercel

| Plataforma | Esforço | Custo | O que cobre | Limitação |
|---|---|---|---|---|
| **Local (`npm run dev` / `npx vercel dev`)** | Mínimo (já pronto) | R$ 0 | Frontend + build + teste direto no `.env.local` | Roda apenas na máquina local |
| **Cloudflare Pages** | Baixo (conecta ao GitHub) | R$ 0 (500 builds/mês) | Preview público do frontend (`dist/`) a cada push | Não executa as funções `/api/*.js` da Vercel sem adaptar |
| **Netlify** | Baixo (conecta ao GitHub) | R$ 0 (300 min/mês) | Preview público do frontend (`dist/`) | Não executa `/api/*.js` no formato Vercel sem adaptar |
| **GitHub Pages** | Baixo (já existe workflow no repo) | R$ 0 | Preview estático do frontend | Apenas estático (sem `/api/*`) e exige `base` se não usar domínio próprio |

**Recomendação:** Para apenas visualizar o frontend sem esforço e sem impactar o projeto, **Cloudflare Pages** (conectado ao repo em modo somente leitura para `npm run build` → `dist`) ou **rodar localmente (`npm run dev`)** são as opções mais simples e sem custo. As rotas `/api/*` permanecem na Vercel.
