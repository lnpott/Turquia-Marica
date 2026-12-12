# Próximos passos operacionais — Turquia Lanches

> Atualização vigente: 11/12/2026 (BRT). Este resumo substitui os status antigos abaixo; o histórico permanece preservado em `REGISTRO-OPERACIONAL.md`.

## Estado confirmado

| Área | Estado |
|---|---|
| GitHub main | `2d47bb71d8dda90e666551fec74c0a6a27a206eb` |
| PR #92, #94, #95 | Merged |
| PR #93 | Fechada sem merge, supersedida pela #95 |
| Supabase principal | `ACTIVE_HEALTHY`, PostgreSQL 17.12 |
| Migrations | 8/8 versões remotas correspondem aos arquivos locais |
| Tabelas | 8/8 presentes, RLS habilitado |
| Branch Supabase main | `FUNCTIONS_DEPLOYED`, preview `ACTIVE_HEALTHY` |
| Vercel Production | `READY`, commit `2d47bb7` |
| CI Quality #280 | Success, incluindo check e Playwright E2E |
| Runtime errors Vercel | Nenhum cluster retornado na janela de 24h |

## Execução imediata

1. Validar a branch `fix/supabase-readiness-check-2026-12-11`: CI, Preview e `GET /api/ready`.
2. Se readiness falhar no escopo público, corrigir apenas a Data API de catálogo/entrega (schema exposto e grants mínimos). Não conceder acesso público às tabelas de pedidos.
3. Se readiness falhar no escopo backend, revisar variáveis protegidas da Vercel e grants de `service_role`, sem exibir/descriptografar secrets.
4. Após probe 200, validar UI do catálogo remoto e checkout em Preview. Não criar pedido real.
5. Fazer teste controlado de RPC/idempotência apenas em ambiente de teste, com dados descartáveis e sem tocar em pedidos comerciais.
6. Registrar resultados e atualizar checklist.

## Pendências e bloqueios

- Default ACL de objetos futuros criados por `supabase_admin` permanece amplo. Requer intervenção administrativa suportada; a sessão atual não tem membership desse role.
- Preços do banco (R$ 14,12) são dados de teste, não publicar como preço comercial.
- Não há grupos/opções cadastrados no banco.
- Preços oficiais, produtos/opcionais, taxas/raios, horário, operação WhatsApp/pagamento e aceite de privacidade dependem de confirmação da loja.
- Nenhum pedido real deve ser criado sem autorização operacional específica.

## Evidências e documentos

- Plano canônico: `documentacao/PLANO-EXECUCAO-2026-12-11.md`
- Auditoria Supabase: `documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md`
- Reconciliação de migrations: `documentacao/RECONCILIACAO-MIGRATIONS-SUPABASE-2026-12-12.md`
- Contexto para agentes: `TURQUIA_AI_CONTEXT.md`
- Registro de execução: `documentacao/REGISTRO-OPERACIONAL.md`

Meta de custo adicional permanece R$ 0 / US$ 0. Não criar projetos/branches pagos, não alterar dados de produção e não executar reset, repair ou db push sem plano específico e autorização.
