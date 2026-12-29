# TURQUIA_AI_CONTEXT.md — Handoff obrigatório para agentes

> Leia este arquivo, depois `AGENTS.md`, `PRODUTO.md`, `ROADMAP.md` e o início do `documentacao/REGISTRO-OPERACIONAL.md`. Revalide estado remoto antes de agir.
> Atualizado: 28/12/2026 (BRT).

## Projeto

- Turquia Lanches — site, catálogo e pedidos; Parque Nanci, Maricá/RJ.
- Produção: https://turquia-marica.vercel.app/
- GitHub: `lnpott/Turquia-Marica`
- Vercel: `turquia-marica`
- Supabase: `sxpsewnfgpkppqivzvcc`, `sa-east-1`

## Estado remoto observado

- GitHub `main`: SHA `35fa5938c529b662b7684c1aaa1602ad98685a4e`.
- Production Vercel: deployment `dpl_BQHxcnFpkrgiq6VXjZhG5KkWLNTM`, READY no SHA `35fa593`.
- Supabase ACTIVE_HEALTHY, PostgreSQL 17.12, 11 migrations.
- 8 tabelas com RLS; 5 categorias, 18 produtos, 3 zonas, 1 pedido/1 item histórico; grupos/opções sem registros.
- Admin ampliado implementado/publicado; teste autenticado CRUD completo ainda pendente.
- Checkout Production desativado. Preços R$ 14,12 são dados de teste.

## Documentos canônicos

- `PRODUTO.md`: produto e princípios.
- `ROADMAP.md`: status, prioridades, bloqueios e próximo passo.
- `AGENTS.md`: regras de execução e protocolo de rastreabilidade.
- `documentacao/REGISTRO-OPERACIONAL.md`: plano prévio + execução real + resultados/evidências.
- `documentacao/CHECKLIST-LANCAMENTO.md`: gates de lançamento.
- `documentacao/DECISOES-PENDENTES.md`: decisões e confirmações humanas.
- `documentacao/OPERACAO-ADMIN.md`: manual do painel.
- Auditorias e histórico são apoio datado, não fonte de status atual.

## Próxima ação

P0 no ROADMAP: validação autenticada completa do painel em ambiente/dados controlados, com token legítimo, CRUD reversível, persistência e atualização da vitrine. Registrar o plano antes e os resultados depois.

## Regras críticas

- Não expor segredos, não inventar dados comerciais, não criar pedidos reais/testes em banco de produção sem autorização.
- Não alterar preço ou dados comerciais sem confirmação da loja.
- Não habilitar checkout sem validação e aceite comercial explícito.
- Não executar migration, reset, repair, grant/revoke ou mudança de ACL em produção sem diagnóstico, plano, autorização e rollback.
- Não afirmar teste, commit, push, PR ou deploy sem evidência.
- Identificar agente executor, modelo/versão se conhecidos, ferramenta, plano e resultado real em cada tarefa.
- Se executor/modelo não puder ser comprovado, escrever `Não identificado`, sem adivinhar.
