# Auditoria técnica — 04/12/2026

## Escopo e método

Auditoria somente leitura do repositório GitHub, estado das PRs, workflows recentes, código administrativo/pedidos, migration de seed e tentativa de consulta ao Supabase e Vercel. Nenhuma alteração foi aplicada ao banco, aos preços, aos pedidos, aos segredos ou à produção.

**Limitação importante:** a consulta SQL ao projeto Supabase `sxpsewnfgpkppqivzvcc` falhou nesta execução com `Database is possibly not accessible at the moment`. Portanto, os dados de catálogo, grants, policies, funções e histórico de migrations anteriormente observados em 29/11 não foram reconfirmados em 04/12. Devem ser tratados como último baseline conhecido, não como estado atual certificado.

## Estado do GitHub

- Repositório: `lnpott/Turquia-Marica`
- Branch: `main`
- HEAD consultado: `b8704cb54c6e927d696db00cd2868cd29293a306`
- Quality do commit: sucesso — workflow run [46317884789](https://github.com/lnpott/Turquia-Marica/actions/runs/46317884789)
- Pages build/deployment: sucesso — workflow run [46317883942](https://github.com/lnpott/Turquia-Marica/actions/runs/46317883942)

### Situação das PRs

| PR | Estado GitHub | Merge real | Conclusão |
|---|---|---|---|
| #66 | Aberta, draft | Não | Hardening de RLS/checkout/seed ainda não integrado |
| #69 | Fechada | Não (`merged_at=null`) | Não presumir que correções de payload foram incorporadas |
| #71 | Fechada | Não (`merged_at=null`) | Registro documental da PR não foi integrado por essa PR |
| #72 | Fechada | Sim, 29/11 | Correção de IDs textuais integrada no commit atual |

PR #69 foi fechada em 29/11 sem merge. PR #71 também foi fechada sem merge. Não tratar o campo `merge_commit_sha` isoladamente como prova de merge; o indicador conclusivo é `merged_at`.

## Achados verificáveis no código da main

### 1. Migration de seed sobrescreve preço — alta prioridade

Arquivo: `supabase/migrations/20261128120000_align_products_menu_seed.sql`.

O bloco `ON CONFLICT (id) DO UPDATE` inclui `price_cents = EXCLUDED.price_cents` e define valor de seed 2990. Se essa migration/seed for reaplicada em contexto que execute o upsert, pode sobrescrever preço editado pelo painel. Isso viola a regra operacional pretendida de que o painel autenticado seja o único caminho de edição de preço.

**Ação:** corrigir o upsert para preservar `products.price_cents` em conflitos e criar teste que prove que uma reexecução de seed não altera preço já existente. Não executar migration ou seed em produção antes da correção e revisão.

### 2. API administrativa

Arquivo: `api/admin.js`.

Confirmado no código:
- exige `ADMIN_TOKEN` e responde 401 quando não confere;
- utiliza `SUPABASE_SERVICE_ROLE_KEY` apenas no backend;
- PATCH de produto permite somente um campo por requisição, `price_cents` ou `status`;
- preço deve ser inteiro entre 0 e 1.000.000 centavos;
- IDs de produto passam por `isValidProductId`, IDs de pedido por `isValidOrderId`;
- a edição efetiva grava em `products` via Supabase.

**Pendente:** teste de integração do GET/PATCH com mock confiável do Supabase, incluindo autorização ausente/inválida, ID inexistente, preço inválido, status inválido e confirmação de que nenhum outro campo pode ser alterado. Não testar token real nem documentar/alterar seu valor.

### 3. API de pedidos

Arquivo: `api/orders.js`.

Confirmado no código:
- valida payload antes de chamar RPC;
- usa service role no backend;
- chama `create_order`;
- converte resposta RPC para formato de API;
- retorna 200 para replay e 201 para pedido novo;
- não registra payload, headers ou chaves nos logs.

**Pendente:** revisão SQL da RPC e testes de integração para cardinalidade de opcionais, limites numéricos, duplicidade, concorrência de idempotência e equivalência do snapshot retornado em replay. A consulta SQL atual não foi possível, portanto nenhuma conclusão nova sobre a implementação remota da RPC é certificada nesta auditoria.

### 4. Seed e fonte única de preços

Os documentos de preço na main registram 18 produtos com valor fictício de R$ 14,12 em 29/11, mas a leitura atual do banco falhou. Assim, o valor continua sendo o último valor documentado, não uma confirmação remota em 04/12.

A arquitetura documentada continua sendo:
- Supabase `products.price_cents` como fonte única de leitura;
- painel `/admin` como único caminho autorizado de escrita;
- site, sacola e checkout somente leitores;
- pedido mantém snapshot histórico;
- `ADMIN_TOKEN` fora de escopo.

## Supabase — estado e pendências

A tentativa de executar SQL read-only falhou por indisponibilidade/acessibilidade do banco. Não foram executados UPDATE, DDL, migrations, repair ou alterações de permissões.

Último baseline previamente registrado em 29/11 (não reconfirmado nesta rodada):
- grants amplos para `anon` e `authenticated`;
- policies permissivas em categorias/produtos/opcionais;
- tabelas de pedidos sem policies próprias;
- `handle_updated_at` com search_path não fixado;
- duas FKs sem índices de cobertura;
- migration de alinhamento de seed ainda precisava ser conciliada com histórico remoto.

**Ação obrigatória ao recuperar conexão:** repetir consultas read-only de grants, RLS, policies, funções, índices, advisors e histórico de migrations antes de elaborar/aplicar qualquer migration corretiva.

## Vercel

- O cartão de deployments consultado foi aberto, mas a execução não retornou metadados textuais suficientes nesta rodada para registrar um novo SHA/status de produção com precisão.
- A consulta de erros de runtime para a janela de sete dias retornou “No runtime errors found”.

A ausência de erros agregados não substitui teste funcional de checkout, admin ou pedido.

## Plano corretivo atualizado

1. Recuperar acesso de leitura ao Supabase e reconfirmar baseline real.
2. Corrigir migration/seed para nunca sobrescrever `price_cents` de produto existente.
3. Testar que somente PATCH autenticado do painel altera preço.
4. Reabrir/substituir PR de integridade de pedidos (a #69 foi fechada sem merge) e completar revisão SQL da RPC.
5. Reconciliar PR #66, remover conflito, retirar draft após revisão, validar policies/grants em staging e CI.
6. Adicionar índices das FKs somente após confirmar ausência e impacto.
7. Executar testes integrados em staging e auditoria pós-deploy.

## Restrições preservadas

- Nenhuma alteração de preço, pedido ou dado pessoal.
- Nenhuma migration aplicada.
- Nenhuma alteração em `ADMIN_TOKEN` ou outros segredos.
- Nenhum pedido de teste criado.
- Nenhuma alteração de produção.

## Resultado

**Auditoria parcial concluída.** A main e seus workflows foram verificados; os riscos de seed e a situação real das PRs foram confirmados. A auditoria do estado remoto do banco permanece inconclusiva por indisponibilidade do conector Supabase. Não liberar correções de banco em produção com base em dados antigos.
