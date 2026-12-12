# Turquia Lanches

Site institucional, catálogo digital e fluxo de pedidos da **Turquia Lanches**, em Parque Nanci, Maricá/RJ.

**Produção:** https://turquia-marica.vercel.app/

## Estado atual

**Revalidação técnica: 12/12/2026 (BRT), pós-merge PR #105.**

- Main: commit `7a8e96f2cf00cc587e064f09d9214d934deb5f02`; PR #105 integrada por squash. PR #104 fechada como supersedida, com documentação incorporada.
- GitHub Actions Quality #332: `npm run check` e Playwright E2E aprovados.
- O código do catálogo com preço único está na `main`, mas ainda não foi publicado: Vercel bloqueou o deployment automático pelo limite diário do plano Hobby. Production continua no commit `6a3ebee` até novo deployment READY.

- GitHub `main`: commit `24dc0f450f5ccf9dc87d40e7ad72a15c6089d26f`.
- PRs #92, #94, #95 e #96 estão merged. PR #93 foi encerrada sem merge por estar supersedida pela #95.
- Supabase `turquia-lanches`: `ACTIVE_HEALTHY`, PostgreSQL 17.12; oito tabelas com RLS. As oito migrations remotas agora correspondem aos oito arquivos em `supabase/migrations`. Branch Supabase `main`: `FUNCTIONS_DEPLOYED`, preview `ACTIVE_HEALTHY`.
- Risco residual: default ACL de objetos futuros criados por `supabase_admin` continua amplo e requer correção administrativa própria. Não tentar contornar privilégios.
- Vercel Production: deployment `READY` no commit `24dc0f4`; `/api/ready` 200 em produção. `/api/health` 200 (liveness); `/api/admin` sem token 401; `/api/orders` GET 405 (rota aceita POST).
- Variáveis necessárias de produção constam configuradas na Vercel; valores secretos não foram lidos.
- PR #96 adiciona `/api/ready`. Preview READY no commit `8582134`; endpoint 200 confirmou catálogo público, bloqueio de pedidos para anon e acesso backend administrativo. CI Quality #283 passou com `npm run check` e Playwright E2E. PR permanece aberta aguardando merge.
- Runtime errors da Vercel: nenhum encontrado na janela consultada de 24h. CI do commit atual de `main`: Quality #280 concluído com sucesso, incluindo `npm run check` e Playwright E2E.
- Lançamento comercial continua bloqueado: preços do banco são dados de teste (R$ 14,12), não há grupos/opções cadastrados e falta aceite da loja.

Deployment READY, liveness 200 e CI verde não significam, isoladamente, integração ponta a ponta nem autorização para operar comercialmente.

## Plano de execução

O documento operacional canônico é [Plano de execução e recuperação (11/12/2026)](documentacao/PLANO-EXECUCAO-2026-12-11.md). A ordem é:

1. P0: migration ledger alinhado e Supabase ativo; tratar o default ACL de `supabase_admin` pela via administrativa suportada.
2. P1: PR #92 merged; validar os papéis reais da Data API com `/api/ready`, sem grants públicos nas tabelas de pedidos.
3. P2: concluir readiness em Preview, testar catálogo/checkout/admin/RPC/idempotência e manter pedidos reais fora dos testes.
4. P3: confirmar preços, produtos, opcionais, entrega, WhatsApp, pagamento e privacidade com a loja.
5. P4: manter a documentação e as evidências sincronizadas.
6. P5: piloto controlado e lançamento somente com aceite da loja.

## Documentação do projeto

| [Auditoria P0 do Supabase (12/12/2026)](documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md) | Evidências read-only, contagens, grants, policies e drift de migrations |

| Arquivo | Responsabilidade |
|---|---|
| [documentacao/PLANO-EXECUCAO-2026-12-11.md](documentacao/PLANO-EXECUCAO-2026-12-11.md) | Plano operacional canônico e prioridades P0–P5 |
| [GUIA.md](GUIA.md) | Estado técnico confirmado, distinguindo código de operação |
| [ROADMAP.md](ROADMAP.md) | Produto-alvo, fases e critérios de aceite |
| [TURQUIA_AI_CONTEXT.md](TURQUIA_AI_CONTEXT.md) | Handoff obrigatório para agentes de IA |
| [documentacao/PROXIMOS-PASSOS.md](documentacao/PROXIMOS-PASSOS.md) | Próxima ação operacional |
| [documentacao/DECISOES-PENDENTES.md](documentacao/DECISOES-PENDENTES.md) | Decisões comerciais e confirmação da loja |
| [documentacao/CHECKLIST-LANCAMENTO.md](documentacao/CHECKLIST-LANCAMENTO.md) | Gate técnico e comercial para lançamento |
| [documentacao/REGISTRO-OPERACIONAL.md](documentacao/REGISTRO-OPERACIONAL.md) | Histórico do que foi e não foi executado |
| [AGENTS.md](AGENTS.md) | Regras globais para agentes de desenvolvimento |
| [documentacao/PLANO-IMPLANTACAO-CATALOGO-PEDIDOS.md](documentacao/PLANO-IMPLANTACAO-CATALOGO-PEDIDOS.md) | Arquitetura funcional e técnica de referência |
| [documentacao/PLANO_GROK_03_APP_INTEGRACAO.md](documentacao/PLANO_GROK_03_APP_INTEGRACAO.md) | Histórico do lote GROK-03, já integrado |

## O que já existe no código

- Aplicação React/Vite e rotas institucionais, catálogo, sacola, checkout e administração.
- Leitura do catálogo Supabase como única fonte de produtos e preços; falha/timeout não publica produtos ou preços locais. Imagens locais podem complementar a apresentação.
- Bloqueio do checkout quando os preços remotos não estão confirmados.
- Endpoint server-side de pedidos e RPC transacional.
- Idempotência e snapshots de itens/opcionais.
- Painel administrativo protegido por token server-side.
- Migrations de hardening e GROK-03 versionadas.

A existência dessas implementações não substitui os testes integrados após a reativação do banco.

## Princípios e salvaguardas

1. Supabase é obrigatório para catálogo, preços e pedidos.
2. O navegador não é autoridade de preço, taxa ou total.
3. WhatsApp é canal complementar, não banco de dados nem prova de aceite/pagamento.
4. Não publicar preços de teste (incluindo R$ 14,12) como comerciais.
5. Não inventar produtos, opcionais, taxas, zonas ou regras operacionais.
6. Não alterar pedidos/snapshots históricos.
7. Não expor `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_TOKEN` ou outros segredos.
8. Não executar reset, drop, truncate, seed ou reparo de migrations sem diagnóstico, plano e autorização específica.
9. Meta de custo adicional: R$ 0 / US$ 0, sem contratar serviços sem autorização.

## Comandos

```bash
npm install
npm run dev
npm run lint
npm run test
npm run build
npm run check
npm run test:e2e
```

## Fontes de verdade

- Código e configuração real determinam o que está implementado.
- O plano de execução datado determina prioridades e bloqueios atuais.
- `GUIA.md` registra o estado técnico observado.
- `ROADMAP.md` define o produto-alvo e critérios de conclusão.
- `documentacao/DECISOES-PENDENTES.md` separa decisões já alinhadas das confirmações ainda necessárias.
- Evidência mais recente prevalece sobre registros históricos; histórico não deve ser apagado para esconder mudanças de estado.
