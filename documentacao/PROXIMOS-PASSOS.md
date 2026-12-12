# Próximos passos operacionais — Turquia Lanches

**Atualização vigente:** 12/12/2026.  
**Plano canônico:** [PLANO-EXECUCAO-2026-12-11.md](PLANO-EXECUCAO-2026-12-11.md).  
**Auditoria P0:** [AUDITORIA-SUPABASE-P0-2026-12-12.md](AUDITORIA-SUPABASE-P0-2026-12-12.md).

## Estado atual

| Tema | Situação |
|---|---|
| GitHub `main` | Commit auditado `164f671` |
| Vercel Production | Deployment READY |
| Homepage | HTTP 200 |
| `/api/health` | HTTP 200, somente liveness |
| `/api/admin` sem token | HTTP 401 |
| Supabase `turquia-lanches` | **ACTIVE_HEALTHY** em 12/12 |
| Dados do banco | Preservados: 5 categorias, 18 produtos, 3 zonas, 1 pedido e 1 item |
| Migrations | **Divergência remoto × GitHub**; não executar db push/repair/reset |
| Default ACL | `supabase_admin` ainda concede privilégios amplos a objetos futuros em public |
| Branch Supabase | `main` listada como `MIGRATIONS_FAILED`, preview status ACTIVE_HEALTHY |
| PR #92 | Aberta; dois findings pendentes |
| Lançamento | Bloqueado |

## P0 — concluir reconciliação do Supabase

A auditoria read-only inicial foi concluída em 12/12. O banco está ativo e os dados existem. Faltam:

1. Reconciliar o ledger remoto (8 migrations) com os arquivos versionados (8 arquivos com timestamps/conteúdos divergentes).
2. Diagnosticar a branch Supabase `main` com status `MIGRATIONS_FAILED`, sem reset/rebase.
3. Tratar default ACL de `supabase_admin`: a sessão atual `postgres` não é membro desse role e não pode alterar seus defaults. Obter via administrativa autorizada ou orientação Supabase.
4. Confirmar configuração efetiva de exposição da Data API.
5. Registrar a reconciliação e o risco residual antes de iniciar P1.

**Proibido até concluir:** `supabase db push`, `migration repair`, reset, rebase, reaplicação de migration, seed ou qualquer alteração de dados.

## Depois do P0

- **P1:** corrigir PR #92 e validar Data API, grants e RLS sem expor pedidos ao público.
- **P2:** validar catálogo, checkout, preços calculados no servidor, opcionais/snapshots, idempotência, criação/leitura de pedidos e painel admin. Implementar readiness check real, distinto do health de liveness.
- **P3:** confirmar dados comerciais e operacionais com a loja.
- **P4:** consolidar evidências nos documentos canônicos.
- **P5:** QA final, piloto autorizado, rollback conhecido e aceite formal da loja.

## Critério de pronto para produção

- [ ] Ledger remoto e migrations GitHub reconciliados, sem reexecutar migrations aplicadas.
- [ ] Branch `MIGRATIONS_FAILED` diagnosticada e estado resolvido/documentado.
- [ ] Default ACL de `supabase_admin` corrigido por via administrativa autorizada ou risco formalmente aceito com controles.
- [ ] Configuração Data API confirmada.
- [ ] RLS, grants, policies e funções validados.
- [ ] PR #92 corrigida, revisada e integrada.
- [ ] Catálogo remoto e checkout validados ponta a ponta.
- [ ] Readiness check confirma a dependência Supabase.
- [ ] Preços e catálogo comerciais aprovados pela loja.
- [ ] Opcionais e entrega refletem regras reais.
- [ ] Admin, idempotência, snapshots e autorização testados.
- [ ] `npm run check`, E2E e smoke tests aprovados.
- [ ] Política de privacidade/retencão e operação definidas.
- [ ] Piloto autorizado e checklist assinado.

## Restrições permanentes

- Não alterar preços de teste ou históricos.
- Não criar pedido real sem autorização.
- Não expor segredos nem abrir acesso público às tabelas de pedidos.
- Não contratar serviços pagos.
- Registrar o que foi e não foi feito em `REGISTRO-OPERACIONAL.md`.
