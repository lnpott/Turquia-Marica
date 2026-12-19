# Registro operacional — Turquia Lanches

Regra permanente: em cada sessão ops, registrar **o que foi** e **o que não foi** feito.

---

## Sessão 19/12/2026 (BRT) — Revalidação baseline + Issue #114 P1 (parcial)

**Responsável da conta GitHub:** `lnpott`  
**Assistente:** Grok  
**Horário aproximado:** ~02:40–03:00 -03

### Baseline revalidado (evidência)

| Item | Valor | Evidência |
|------|-------|-----------|
| `main` HEAD | `81bf65e80b96d43e8f70e0e32d1161db3941d4a9` | `git rev-parse HEAD` / log |
| Último commit | Docs/limpeza estrutura oficial (#115) | git log |
| PRs abertas | 0 | GitHub API `/pulls?state=open` |
| Issue #114 | open — Admin Fase 2 | GitHub API |
| Production `/api/health` | 200 JSON `{status:ok,service:turquia-lanches}` | curl 19/12/2026 |
| Production `/api/ready` | 200, `checkoutEnabled=false`, checks: publicCatalog=ok, publicOrders=blocked, serverAdmin=ok | curl |
| Production `/api/admin` sem token | 401 `{error:UNAUTHORIZED}` | curl GET e PATCH |
| Production `/` e `/admin` | 200 HTML (SPA) | curl |
| Unit tests | 123/123 passed (`vitest run`) | npm test |
| Lint | 0 errors, 1 warning pré-existente (react-refresh CartContext) | npm run lint |
| Build | `vite build` + `audit:demo-leak` limpo | npm run build |

Documentação canônica em `main` ainda citava SHA `18abba2` (PR #113); o estado real de `main` é `81bf65e` (PR #115). Production smoke confirma o mesmo comportamento esperado no commit publicado.

### O que foi feito (código / testes sem credencial)

1. Clone fresco e inspeção de `api/admin.js`, `api/lib/adminValidation.js`, `src/pages/AdminPage.jsx` e testes `tests/admin-*.js(x)`.
2. Smoke HTTP de Production (somente leitura / unauthenticated):
   - homepage 200
   - `/api/health` 200
   - `/api/ready` 200 com checkout desligado e serverAdmin ok
   - `/api/admin` GET e PATCH sem Authorization → 401
   - `/admin` entrega SPA 200
3. Suíte automatizada local: 123 testes passando, incluindo cobertura de token inválido, campos não permitidos no PATCH, validação de IDs e comportamento do painel.
4. Build de produção e lint sem regressão.
5. Confirmação: **nenhuma credencial administrativa (`ADMIN_TOKEN`) está disponível neste ambiente**. Não houve tentativa de adivinhar, extrair ou contornar o token.

### O que não foi feito / permanece bloqueado

- [ ] Autenticação real no `/admin` com token legítimo (requer entrega segura do token pelo responsável da conta)
- [ ] GET autenticado de products/orders em Production
- [ ] PATCH controlado de `status` em produto de teste + restauração
- [ ] PATCH controlado de `price_cents` com valor de teste autorizado + restauração
- [ ] Confirmação de persistência em `products.price_cents` e evento `turquia:catalog-updated` na vitrine
- [ ] Correção do default ACL residual de `supabase_admin` (sem membership administrativa nesta sessão)
- [ ] Qualquer escrita no banco, criação de pedido ou ativação de checkout
- [ ] Alteração de preços comerciais ou dados de negócio

### Procedimento exato restante (manual autorizado)

1. O responsável (`lnpott`) fornece o `ADMIN_TOKEN` de Production por canal seguro (não chat público, não issue, não commit).
2. Em navegador privado, abrir `https://turquia-marica.vercel.app/admin`, colar o token e autenticar.
3. Verificar listagem de produtos (18 itens, preços de teste R$ 14,12) e pedidos (1 histórico).
4. Escolher **um** produto de teste acordado; anotar `id`, `status` e `price_cents` originais.
5. PATCH status → `out_of_stock` → confirmar na UI e na vitrine pública → restaurar `active`.
6. (Somente se explicitamente autorizado) PATCH `price_cents` para valor temporário de teste → confirmar persistência → restaurar valor original.
7. Testar logout; recarregar e confirmar que a sessão não persiste; tentar token inválido → 401.
8. Registrar no `REGISTRO-OPERACIONAL.md` apenas evidências sem token, sem dados pessoais e sem valores comerciais reais de teste.

**Restrição:** não executar os passos 5–6 em Production se o produto não for fixture descartável autorizada. Preferir Preview isolado quando P0-03 (isolamento de banco Preview) estiver comprovado.

### Conclusão da sessão

Código e superfície unauthenticated estão estáveis e alinhados aos testes. A validação ponta a ponta com gravação real continua **pendente exclusivamente por ausência de credencial autorizada** neste ambiente. Nenhum defeito de código que bloqueie o P1 foi encontrado; o próximo passo é o passo manual autorizado acima.

### Arquivos alterados nesta sessão

- `documentacao/REGISTRO-OPERACIONAL.md` (este registro)
- `ROADMAP.md` (baseline SHA e status P1)
- `TURQUIA_AI_CONTEXT.md` (handoff atualizado)

Nenhuma alteração de código de aplicação, migration ou secret.

---

## Sessões anteriores

O histórico completo das sessões anteriores permanece no arquivo em `main` e nesta branch após o merge do restante do conteúdo histórico. Para o registro completo de sessões pré-19/12, consulte a versão em `main` até a integração desta atualização.
