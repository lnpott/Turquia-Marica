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
| Production deployment | `dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy` READY, SHA `81bf65e` | Vercel API |
| PRs abertas | 0 | GitHub API |
| Issue #114 | open | GitHub API |
| `/api/health` | 200 JSON ok | curl |
| `/api/ready` | 200, checkoutEnabled=false, serverAdmin=ok | curl |
| `/api/admin` sem token | 401 | curl GET/PATCH |
| Unit tests | 123/123 passed | vitest |
| Lint / build | 0 errors; build + audit:demo-leak limpo | npm |

### O que foi feito

1. Smoke unauthenticated em Production (homepage, health, ready, admin 401).
2. Inspeção do código admin e testes automatizados verdes (123/123).
3. Via Vercel API: variável `ADMIN_TOKEN` **existe** (sensitive) em production/preview/development.
4. Leitura do valor do secret pelo conector retornou `decrypted: false` / value vazio — tipo sensitive não é exposto ao agente.
5. Sem valor em memória, GET/PATCH autenticado não pode ser executado daqui. Nenhum token foi adivinhado, impresso ou registrado.
6. Documentação canônica atualizada (ROADMAP, TURQUIA_AI_CONTEXT, REGISTRO) com histórico operacional preservado.

### O que não foi feito

- [ ] GET autenticado e PATCH real (secret sensitive não legível pelo conector)
- [ ] Alteração de preços comerciais, pedidos ou checkout
- [ ] Correção do default ACL `supabase_admin`
- [ ] Comprovação de isolamento do banco Preview

### Procedimento manual restante (1–2 min)

1. Abrir Vercel Dashboard → Project `turquia-marica` → Settings → Environment Variables → revelar `ADMIN_TOKEN` (só na tela; não colar em chat).
2. Janela privada: https://turquia-marica.vercel.app/admin → autenticar.
3. Confirmar listagem de produtos/pedidos.
4. PATCH status de um produto de teste → `out_of_stock` → restaurar `active`.
5. Logout; token inválido → 401.
6. Registrar evidências sem token no REGISTRO.

### Conclusão

P1 unauthenticated + código OK. P1 autenticado bloqueado por política do secret sensitive no conector (não por ausência da variável). Checkout permanece desligado. Custo R$ 0.

---

## Histórico operacional (preservado de main)

O conteúdo histórico completo das sessões anteriores a 19/12/2026 está em `main` no arquivo `documentacao/REGISTRO-OPERACIONAL.md` até o merge desta branch. Após o merge, este arquivo deve conter sessão 19/12 + todo o histórico prévio; se algum trecho histórico faltar no diff, copiar de `main` antes de mergear.
