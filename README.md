# Turquia Lanches

Site institucional, catálogo digital e fluxo de pedidos da **Turquia Lanches**, em Parque Nanci, Maricá/RJ.

**Produção:** https://turquia-marica.vercel.app/

## Estado atual

**Última auditoria de infraestrutura: 11/12/2026 (BRT).**

- GitHub: repositório acessível; branch `main` auditada no commit `164f67193f068573d0757ab8c9b67ab947aed46d`.
- Vercel: deployment de produção READY; homepage HTTP 200.
- APIs: `/api/health` HTTP 200 (liveness apenas); `/api/admin` sem token HTTP 401.
- Supabase: projeto `turquia-lanches` está **ACTIVE_HEALTHY** na consulta de 12/12. Dados preservados (5 categorias, 18 produtos, 3 zonas, 1 pedido). P0 avançou: migration ledger reconciliado na PR #94 (`dbd72e4`). Permanecem o diagnóstico da branch Supabase em transição e o risco residual de default ACL de `supabase_admin`. Consulte [Auditoria P0](documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md).
- PR #92: merged em 12/12/2026, com a allowlist corrigida para incluir as tabelas administrativas backend-only. A configuração efetiva da Data API ainda precisa ser aplicada no Dashboard.
- Lançamento comercial: **bloqueado** até concluir recuperação do banco, segurança, testes integrados e confirmação dos dados da loja.

A build/deployment READY não comprova conectividade nem prontidão do banco. O endpoint `/api/health` atual verifica liveness e não consulta o Supabase.

## Plano de execução

O documento operacional canônico é [Plano de execução e recuperação (11/12/2026)](documentacao/PLANO-EXECUCAO-2026-12-11.md). A ordem é:

1. P0: concluir a reconciliação read-only do Supabase ativo, corrigir rastreabilidade de migrations e resolver o default ACL por via administrativa autorizada, sem reset.
2. P1: corrigir os findings da PR #92 e concluir a configuração da Data API sem acesso público a pedidos.
3. P2: validar catálogo, checkout, criação de pedidos, snapshots, idempotência e painel administrativo.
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
- Leitura do catálogo Supabase com contingência local provisória.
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
