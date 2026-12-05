# Fase B — auditoria read-only Supabase

> **Atualização de 05/12/2026:** a etapa que inicialmente só tinha acesso REST foi complementada por consultas SQL read-only via conector Supabase. O resultado atual está resumido abaixo e detalhado em `documentacao/AUDITORIA-2026-12-05.md`; esta atualização substitui o estado de bloqueio por falta de conector descrito no registro histórico.

## O que o assistente conseguiu sem SQL Admin (05/12/2026)

Acesso **somente** via API REST pública (chave `anon` embutida no bundle do frontend — esperada e protegida por RLS):

| Recurso | Resultado |
|---------|-----------|
| Projeto URL | `https://sxpsewnfgpkppqivzvcc.supabase.co` |
| Produtos | **18** linhas; **todas** com `price_cents = 1412` (R$ 14,12) |
| Categorias | 5 (combos, lanches, porcoes, bebidas=construction, sobremesas) |
| Zonas | 3 ativas (500 / 800 / 1200 centavos) |
| `orders` via anon | `[]` (sem linhas visíveis — esperado se sem policy de SELECT) |
| `order_items` via anon | `[]` |

**Não foi possível** via REST confirmar `TRUNCATE` / grants / policies / histórico de migrations. Isso exige o SQL Editor (role privilegiada).

## Script canônico

Arquivo: `supabase/scripts/fase-b-readonly-audit.sql`

1. Abra [Supabase Dashboard](https://supabase.com/dashboard/project/sxpsewnfgpkppqivzvcc/sql/new)
2. Cole e execute o script inteiro
3. Exporte/cole os resultados em `documentacao/REGISTRO-OPERACIONAL.md` ou numa issue/PR

## Prompt curto (copiar/colar para outro agente ou você)

```text
Projeto Supabase turquia-lanches (sxpsewnfgpkppqivzvcc).
Execute APENAS o script supabase/scripts/fase-b-readonly-audit.sql no SQL Editor.
É 100% read-only (sem DDL/DML/GRANT).
Devolva os result sets das queries 4 e 5 (grants e has_table_privilege TRUNCATE)
e da query 8 (schema_migrations).
Não aplique a migration 20261205120000_harden_public_privileges.sql.
```

## Depois dos resultados

- Se `anon_truncate = true` em qualquer tabela → **manter bloqueio** de lançamento até Fase C (staging da migration de hardening).
- Se migrations divergirem do repo → reconciliar em GROK-03 antes de qualquer `db push`.
- Só com autorização explícita: aplicar hardening em **staging**, nunca direto em produção sem teste.


## Revalidação GROK-00/GROK-01 — 05/12/2026 (BRT)

A auditoria read-only atualizada está em [documentacao/AUDITORIA-2026-12-05.md](documentacao/AUDITORIA-2026-12-05.md).

- Supabase voltou a ser confirmado como ACTIVE_HEALTHY, PostgreSQL 17.12 em sa-east-1.
- Estrutura: sete tabelas públicas com RLS; contagens: 5 categorias, 18 produtos, 0 grupos/opções, 3 zonas, 1 pedido e 1 item. Nenhum dado pessoal do pedido foi consultado.
- Todos os 18 produtos estão ativos e com price_cents=1412 (R$ 14,12), valor de teste, não comercial.
- Policies: cinco policies permissivas de SELECT para public; quatro com USING(true), uma de zonas com active=true. Nenhuma policy em orders/order_items.
- anon e authenticated mantêm SELECT/INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER efetivos nas sete tabelas. RLS não bloqueia TRUNCATE.
- Sequence orders_order_number_seq mantém USAGE/SELECT/UPDATE para anon/authenticated.
- Default ACLs amplas persistem para objetos criados por postgres e supabase_admin.
- create_order(jsonb) segue SECURITY DEFINER, search_path=public, EXECUTE apenas para service_role entre os papéis consultados.
- handle_updated_at() continua com proconfig NULL e EXECUTE público; três triggers a chamam. O advisor de segurança continua apontando search_path mutável.
- Histórico remoto: init_schema, delivery_zones_and_triggers, create_order_rpc (timestamp remoto diferente do local), fix_handle_updated_at_search_path e create_order_grants (timestamp remoto diferente do local). A migration local align_products_menu_seed não consta no histórico remoto.
- Advisors também apontam duas FKs sem índice de cobertura e seis índices unused; não remover índices só por esse sinal.
- GitHub main auditada em 026040bf6966d9268755c150a6454bbc2499b6d3, PRs #79 e #80 merged, nenhuma PR aberta. Vercel production READY no mesmo commit; check Vercel success.

### Resultado dos lotes
- GROK-00: concluído.
- GROK-01: concluído no escopo read-only. Diff textual integral das migrations remotas não foi possível porque o conector retorna histórico e schema efetivo, não os arquivos SQL remotos.
- GROK-02: bloqueado até staging isolado, revisão da migration e autorização explícita.

Nenhuma escrita foi feita no banco. A migration 20261205120000_harden_public_privileges.sql continua não aplicada e não autorizada para produção.
