# Turquia Lanches

Site institucional, catálogo digital e fluxo de pedidos da Turquia Lanches, em Parque Nanci, Maricá/RJ.

- Produção: https://turquia-marica.vercel.app/
- GitHub: https://github.com/lnpott/Turquia-Marica
- Vercel: projeto `turquia-marica`
- Supabase: projeto `sxpsewnfgpkppqivzvcc`, região `sa-east-1`

## Estado resumido

Atualização documental e verificação read-only em **28/12/2026 (BRT)**. Consulte `ROADMAP.md` para o estado atual, bloqueios e plano. Não use snapshots antigos como status vigente.

- GitHub `main` observado em `35fa5938c529b662b7684c1aaa1602ad98685a4e`.
- Vercel Production: deployment `dpl_BQHxcnFpkrgiq6VXjZhG5KkWLNTM`, READY, associado ao SHA `35fa593`.
- Supabase ACTIVE_HEALTHY, PostgreSQL 17.12, 11 migrations remotas.
- Banco: 5 categorias, 18 produtos, 3 zonas, 1 pedido e 1 item histórico; grupos/opções sem registros.
- Checkout permanece desativado. Preços de R$ 14,12 são dados de teste, não comerciais.
- O painel administrativo ampliado está implementado e publicado; validação autenticada completa continua pendente.

READY, CI verde ou endpoint de health não comprovam CRUD autenticado, persistência integrada, aprovação comercial ou segurança completa.

## Documentação canônica

| Arquivo | Fonte única para |
|---|---|
| [PRODUTO.md](PRODUTO.md) | Objetivo, escopo, princípios e regras de negócio |
| [ROADMAP.md](ROADMAP.md) | Estado confirmado, pendências, bloqueios, prioridades e próximo passo |
| [TURQUIA_AI_CONTEXT.md](TURQUIA_AI_CONTEXT.md) | Handoff curto obrigatório para qualquer agente |
| [AGENTS.md](AGENTS.md) | Regras de trabalho e rastreabilidade obrigatórias para agentes |
| [REGISTRO-OPERACIONAL.md](documentacao/REGISTRO-OPERACIONAL.md) | Histórico cronológico de planos, executores, alterações, testes e evidências |
| [CHECKLIST-LANCAMENTO.md](documentacao/CHECKLIST-LANCAMENTO.md) | Gates de segurança, validação e liberação comercial |
| [DECISOES-PENDENTES.md](documentacao/DECISOES-PENDENTES.md) | Decisões confirmadas e itens que aguardam confirmação humana |
| [OPERACAO-ADMIN.md](documentacao/OPERACAO-ADMIN.md) | Procedimento operacional do painel para responsáveis autorizados |
| [ASSETS.md](documentacao/ASSETS.md) | Inventário e política de assets |
| [Auditorias](documentacao/auditorias/) | Evidências técnicas datadas, sem autoridade para sobrescrever o estado atual |
| [AGE2](documentacao/AGE2.md) | Protocolo temporário de auditoria colaborativa read-only; nesta rodada está na branch `docs/agent-readonly-improvement-review` |
| [Histórico](documentacao/historico/README.md) | Material legado e índice de arquivos retirados |

AGE2 é um roteiro de revisão, não uma fonte de status nem autorização para alterar o projeto. Só passa a integrar a documentação publicada quando sua branch for revisada e incorporada.

## Instalação e comandos

```bash
npm install
npm run dev
npm run lint
npm test
npm run build
npm run check
npm run test:e2e
```

Confirme os scripts no `package.json` antes de assumir que continuam válidos.

## Fontes de verdade e atualização

1. Código, Git, configurações e serviços reais determinam o que existe/está ativo.
2. `PRODUTO.md` define o produto e seus princípios.
3. `ROADMAP.md` define estado e trabalho futuro.
4. `REGISTRO-OPERACIONAL.md` registra a execução e evidências.
5. `AGENTS.md` rege a atuação dos agentes.
6. Handoff e auditorias apoiam, mas não substituem as fontes acima.

Toda alteração relevante deve ser planejada antes, registrada com agente executor e resultado real depois, seguindo `AGENTS.md`. Nunca declare teste, commit, push, PR ou deploy sem evidência.
