# Próximos passos operacionais — Turquia Lanches

**Atualização vigente:** 11/12/2026 (BRT).  
**Plano canônico:** [PLANO-EXECUCAO-2026-12-11.md](PLANO-EXECUCAO-2026-12-11.md).  
**Regra:** o estado abaixo substitui as instruções antigas deste arquivo. O histórico de execuções está em [REGISTRO-OPERACIONAL.md](REGISTRO-OPERACIONAL.md).

## Estado atual

| Tema | Situação |
|---|---|
| GitHub `main` | Commit auditado `164f671` |
| Vercel Production | Deployment READY |
| Homepage | HTTP 200 |
| `/api/health` | HTTP 200, somente liveness |
| `/api/admin` sem token | HTTP 401 |
| Supabase `turquia-lanches` | **INACTIVE** na consulta de 11/12 |
| PR #92 | Aberta; dois findings pendentes |
| Testes integrados atuais contra Supabase | Não executados porque projeto está INACTIVE |
| Preços/dados comerciais | Não confirmados para publicação |
| Lançamento | Bloqueado |

## Próxima ação: P0 — recuperar Supabase

1. Reativar o projeto existente `sxpsewnfgpkppqivzvcc`; não criar projeto substituto.
2. Confirmar `ACTIVE_HEALTHY`.
3. Executar auditoria read-only de tabelas, migrations, RLS, policies, grants, funções, triggers, sequences, FKs e advisors.
4. Confirmar as oito tabelas esperadas e a preservação dos registros históricos.
5. Revalidar a migration de hardening e a migration de snapshots.
6. Registrar divergências remoto × GitHub antes de qualquer escrita.

**Não executar:** reset, truncate, drop, seed, `db push` ou `migration repair` nesta etapa.

## Depois do P0

- **P1:** corrigir PR #92, incluindo as tabelas de pedidos na allowlist de exposição da Data API, sem conceder grants públicos a essas tabelas; expor apenas `create_order(jsonb)`; manter auto-exposure OFF; tratar a ACL de `supabase_admin` separadamente.
- **P2:** validar catálogo, checkout, preços calculados no servidor, opcionais/snapshots, idempotência, criação/leitura de pedidos e painel admin. Implementar readiness check real, distinto do health de liveness.
- **P3:** confirmar catálogo, preços, fotos, opcionais, entrega, WhatsApp, pagamento, horários e privacidade com a loja.
- **P4:** consolidar evidências nos documentos canônicos.
- **P5:** QA final, piloto autorizado, rollback conhecido e aceite formal da loja.

## Critério de pronto para produção

- [ ] Supabase ativo e auditoria remota concluída.
- [ ] Schema/migrations reconciliados sem perda de dados.
- [ ] RLS, grants, policies, Data API e funções validados.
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
