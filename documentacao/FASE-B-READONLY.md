# Fase B — auditoria read-only Supabase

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
- Se migrations divergirem do repo → reconciliar (GROK-02) antes de `db push`.
- Só com autorização explícita: aplicar hardening em **staging**, nunca direto em produção sem teste.
