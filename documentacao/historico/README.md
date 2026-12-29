# Histórico documental

Esta pasta contém material legado, exports e referências que não são fonte operacional atual.

## Fontes atuais
1. `README.md` — entrada e índice documental.
2. `PRODUTO.md` — conceito e princípios.
3. `ROADMAP.md` — estado, plano, bloqueios e próxima ação.
4. `TURQUIA_AI_CONTEXT.md` — handoff curto.
5. `AGENTS.md` — regras para agentes e rastreabilidade.
6. `documentacao/REGISTRO-OPERACIONAL.md` — execução cronológica e evidências.
7. Checklist, decisões, manual Admin e auditorias conforme índice do README.

## Arquivos retirados do conjunto ativo em 28/12/2026

- `GUIA.md`: obsoleto, substituído pelo ROADMAP; seu conteúdo já indicava descontinuação.
- `documentacao/PROXIMOS-PASSOS.md`: obsoleto, plano duplicado do ROADMAP.
- `documentacao/STATUS-ATUAL-2026-12-12.md` e `STATUS-OPERACIONAL-2026-12-12.md`: snapshots antigos, não são status de 28/12.
- `documentacao/PLANO-EXECUCAO-2026-12-11.md`: plano extenso datado, supersedido pelo ROADMAP consolidado.
- `documentacao/ADMIN-OPERACIONAL.md`: relatório de implementação antigo, supersedido pelo manual `OPERACAO-ADMIN.md`.

Os arquivos foram retirados da árvore ativa, não apagados do histórico Git. Para recuperar o conteúdo, consulte commits anteriores à reorganização de 28/12/2026. Não restaurar esses arquivos como fontes canônicas sem nova revisão.


## Padronização de relatórios de auditoria em 28/12/2026

- `documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md` foi movido para `documentacao/auditorias/AUDITORIA-SUPABASE-P0-2026-12-12.md`. O relatório foi útil como diagnóstico read-only em 12/12, mas seus números, estado de migrations, findings e próximos passos são um snapshot datado, superado por verificações posteriores registradas no ROADMAP e no REGISTRO-OPERACIONAL. O conteúdo foi preservado integralmente; não usar suas conclusões como estado atual.
- `documentacao/auditorias/AUDITORIA-CONTINUIDADE-2026-12-05.md` permanece como evidência histórica da rodada de 05/12. Não é plano operacional vigente.
- Relatórios de auditoria permanecem separados do conjunto canônico porque registram evidências de momentos diferentes. Não os fundir em um único relatório, pois isso apagaria a origem temporal e as diferenças entre estados observados.
