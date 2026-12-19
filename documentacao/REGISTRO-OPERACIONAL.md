# Registro operacional — Turquia Lanches

Regra permanente: em cada sessão ops, registrar **o que foi** e **o que não foi** feito.

---

## Sessão 19/12/2026 (BRT) — Revalidação baseline + Issue #114 P1 (parcial)

**Responsável da conta GitHub:** `lnpott`  
**Assistente:** Grok  
**Horário aproximado:** ~02:40–03:20 -03

### Baseline revalidado (evidência)

| Item | Valor | Evidência |
|------|-------|-----------|
| `main` HEAD | `81bf65e80b96d43e8f70e0e32d1161db3941d4a9` | git |
| Production | `dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy` READY, SHA `81bf65e` | Vercel API |
| PRs abertas | 0 | GitHub API |
| Issue #114 | open | GitHub API |
| `/api/health` | 200 JSON ok | curl |
| `/api/ready` | 200, checkoutEnabled=false, serverAdmin=ok | curl |
| `/api/admin` sem token | 401 | curl |
| Unit tests | 123/123 passed | vitest |
| Lint / build | 0 errors; build limpo | npm |

### O que foi feito

1. Smoke unauthenticated em Production (homepage, health, ready, admin 401).
2. Inspeção do código admin; testes 123/123 verdes.
3. Vercel API: `ADMIN_TOKEN` existe (sensitive) em production/preview/development.
4. Conector não devolve valor de secrets sensitive (`decrypted: false`). Sem valor em memória → GET/PATCH autenticado não executado daqui.
5. Docs canônicas atualizadas. Nenhum token impresso ou registrado.

### O que não foi feito

- GET autenticado / PATCH real (secret não legível pelo conector)
- Preços comerciais, pedidos, checkout
- Default ACL `supabase_admin`
- Isolamento Preview comprovado

### Procedimento manual restante

1. Vercel Dashboard → Environment Variables → revelar `ADMIN_TOKEN` (só na tela).
2. https://turquia-marica.vercel.app/admin → autenticar.
3. Listar produtos/pedidos; PATCH status teste → restaurar; logout/401.
4. Registrar evidências sem token.

### Conclusão

P1 unauthenticated + código OK. P1 autenticado bloqueado por política de secret sensitive no conector. Checkout desligado. Custo R$ 0.

---

## Nota sobre histórico pré-19/12

O histórico detalhado das sessões anteriores permanece em `main` (`documentacao/REGISTRO-OPERACIONAL.md` no commit `81bf65e`). Após merge desta branch, se o histórico prévio não estiver embutido neste arquivo, reaplicar a concatenação: sessão 19/12 + conteúdo de `main` até a linha anterior à sessão 19/12.

Referência: sessões documentadas em main incluem 12/12/2026 (Preview/WhatsApp/RPC/auditoria), 05/12/2026 (Fase A/B, Prioridade 1, GROK-00/01), 11/12/2026 (ready API, PRs #96–#99) e consolidação Gemini.
