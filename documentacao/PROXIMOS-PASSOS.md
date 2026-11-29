# Próximos passos operacionais — Turquia Lanches

> Atualizado em **29/11/2026** após aplicação dos valores fictícios de teste e abertura da execução corretiva da auditoria.
> Preços e roteiro de validação: `documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md`.

## Status atual

| Tema | Situação |
|---|---|
| Código fases 2–8 | Implementado e em produção |
| SPA `/admin` | Disponível; PATCH de preço ainda precisa de correção e validação |
| Sanitização env (`cleanEnv`) | OK (PR #63) |
| `POST /api/orders` | Grava pedidos |
| RPC `create_order` | Funcional em produção; revisão de integridade pendente |
| Fonte de preço | Supabase (`products.price_cents`) |
| Escrita de preço | Caminho autorizado pretendido: painel `/admin` → PATCH → Supabase; exclusividade ainda depende de bloquear seeds/scripts |
| Valores de teste | **18 produtos ativos em R$ 14,12**, valor fictício |
| Preços comerciais oficiais | Ainda aguardando definição da loja |
| `ADMIN_TOKEN` | Mantido como configurado; proibido alterar/rotacionar nesta execução |

## Execução corretiva da auditoria — 29/11/2026

### Regras de execução

1. Trabalhar em branches e PRs; não editar `main` diretamente.
2. Fazer uma etapa por vez, com registro no roadmap antes/depois de cada lote.
3. Não aplicar migrations, SQL mutável, seeds ou alterações de dados em produção durante a implementação.
4. Não criar pedidos reais de teste nem reescrever pedidos existentes.
5. Não alterar preços: os 18 produtos devem permanecer em `price_cents = 1412` até ação explícita da loja pelo painel.
6. Não alterar, rotacionar, imprimir ou documentar troca do `ADMIN_TOKEN`.
7. Não integrar PR nem provocar deploy de produção sem revisão e aceite dos testes.
8. A fonte única de preço permanece `public.products.price_cents`; o painel administrativo autenticado é o caminho autorizado de edição. A exclusividade ainda não está totalmente garantida enquanto seeds/scripts puderem atualizar `price_cents`; a Etapa 3 deve remover esse risco. Checkout, fallback e clientes não podem ser editores.

### Registro de etapas

| Etapa | Escopo | Estado | Evidência / saída |
|---|---|---|---|
| 0 | Registrar plano, restrições e baseline | **Concluída** | Branch `chore/audit-execution-log-2026-11-29`; este registro |
| 1 | Corrigir validação de IDs no PATCH administrativo, preservando validação de UUID para pedidos | Pendente | Testes com IDs reais textuais e UUID |
| 2 | Corrigir checkout para bloquear catálogo provisório/não confirmado | Pendente | Testes de falha/timeout do catálogo |
| 3 | Impedir seeds/scripts de sobrescrever `price_cents` | Pendente | Testes/inspeção dos upserts |
| 4 | Revisar RPC: replay idempotente, opcionais, limites e unicidade de pedido | Pendente | Testes SQL e revisão de migration |
| 5 | Preparar hardening de grants, RLS, funções e default privileges | Pendente | Migration revisada; primeiro validar em staging |
| 6 | Reconciliar histórico de migrations com arquivos versionados | Pendente | Relatório de drift; sem `db push`/repair automático |
| 7 | Revisar isolamento Vercel Preview/Production e dependências | Pendente | Matriz de ambientes sem revelar valores secretos; relatório npm audit |
| 8 | Validar staging e executar auditoria final | Pendente | CI, E2E, testes de segurança e evidências |
| 9 | Rollout de produção | **Bloqueada até aceite explícito** | Exige backup/plano de rollback e autorização |

### Baseline verificado antes das correções

- Branch `main` consultada em `f32b6978f4c276a580f4099d8ad6dc79cf6a81ea`.
- PR #68 integrada; CI da main reportada como aprovada.
- PR #70 integrada; registro documental da auditoria.
- PR #66 aberta em draft, com alterações ainda não integradas e migration não aplicada.
- PR #69 aberta; deve ser reavaliada/atualizada contra a main atual antes de qualquer integração.
- Banco consultado em modo somente leitura: 18 produtos ativos, todos com `price_cents = 1412`; 5 categorias; 3 zonas; 0 grupos/opções; 1 pedido histórico.
- Verificação de integridade dos totais/subtotais/itens existentes sem divergências reportadas.
- Foram identificados privilégios públicos excessivos, políticas de catálogo permissivas, validação UUID incompatível com IDs textuais de produtos, caminho de checkout que não exige confirmação remota, risco de seed sobrescrever preço e lacunas na RPC.
- A Vercel estava com deployment de produção READY na inspeção anterior. Isso não substitui testes funcionais.
- Não foi feita escrita no banco, alteração de preço, criação de pedido, alteração de segredo ou aplicação de migration durante a auditoria.

### Próxima etapa autorizada

Executar somente a **Etapa 1**, em branch própria derivada da main atual: corrigir a validação do identificador do produto em `api/admin.js`, mantendo UUID obrigatório para pedidos e todas as validações de campos/preço/status. Criar testes automatizados para IDs reais (`baca`, `combo-1`, `tabua`, `x-turquia`) e UUID de pedido. Registrar resultado e abrir PR. Não fazer merge automaticamente.

## Etapa comercial — validar edição e propagação dos preços

1. Acessar [https://turquia-marica.vercel.app/admin](https://turquia-marica.vercel.app/admin).
2. Após a correção do PATCH ser integrada e implantada, editar o preço de um produto para outro valor temporário e salvar.
3. Confirmar que o painel mostra o valor salvo.
4. Atualizar o cardápio e conferir que o produto reflete o valor do Supabase.
5. Adicionar o produto à sacola e conferir subtotal e total.
6. Depois do teste, a loja deverá fornecer os preços definitivos dos 18 produtos.
7. Aplicar os valores definitivos pelo painel `/admin` e conferir `products.price_cents`.

O valor R$ 14,12 foi aplicado somente para teste técnico. Não deve ser divulgado nem tratado como preço comercial. A Tábua Mista também está temporariamente em R$ 14,12.

## Demais pendências comerciais

| Item | Ação |
|---|---|
| Fotos | Preencher `image_url` |
| Opcionais | Definir nomes e preços antes de cadastrar |
| Zonas/taxas | Conferir `delivery_zones` |
| Treino operador | Painel + WhatsApp |

## Critério de pronto para operação real

- [x] `/admin` implementado
- [x] Sanitização de env e pedidos gravando
- [x] Fonte única de preços no Supabase
- [x] Valores fictícios de teste aplicados aos 18 produtos
- [x] Plano de correção e restrições registrados
- [ ] PATCH administrativo corrigido e validado com IDs reais
- [ ] Catálogo remoto obrigatório para checkout
- [ ] Seeds sem capacidade de sobrescrever preço
- [ ] RPC e idempotência validadas
- [ ] Hardening SQL revisado e validado em staging
- [ ] Isolamento de ambientes e dependências revisados
- [ ] Cardápio e sacola conferidos após edição
- [ ] Preços comerciais definitivos aplicados
- [ ] Checklist assinado
- [ ] Operador treinado

**Nota:** `ADMIN_TOKEN` permanece inalterado, por decisão explícita.

## Referências

- `documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md` — inventário e validação de preços
- `documentacao/AUDITORIA-LOTE-A-RLS.md` — análise de grants/RLS da PR #66
- `ROADMAP.md`
- `GUIA.md`
- `documentacao/CHECKLIST-LANCAMENTO.md`
- `documentacao/OPERACAO-ADMIN.md`
