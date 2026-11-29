# Auditoria Lote B: painel administrativo

**Escopo:** API `/api/admin` e interface `/admin`.  
**Objetivo:** validar autenticação já existente e limitar os payloads de atualização autorizados.

## Alterações
- API valida IDs de produto como slugs textuais limitados (compatíveis com `products.id TEXT`) e mantém UUID obrigatório para IDs de pedidos (`orders.id UUID`).
- Atualização de produto aceita somente um campo por operação: `price_cents` ou `status`.
- Preço exige inteiro entre 0 e 1.000.000 centavos (inclusive), sem coerção permissiva.
- Status de produto limitado a `active`, `out_of_stock`, `hidden`.
- Status de pedido limitado a `pending`, `confirmed`, `preparing`, `dispatched`, `delivered`, `cancelled`.
- Rejeita arrays, objetos malformados, campos adicionais e entidades desconhecidas.
- Respostas de erro de persistência não expõem mensagens internas do Supabase.
- Token de administrador passa a ser armazenado em `sessionStorage`, encerrando persistência automática entre sessões do navegador, em vez de `localStorage`.
- Interface valida preço antes de enviar, mantendo a validação do servidor como autoridade.

## Limitações e itens não cobertos
- O modelo de token único `ADMIN_TOKEN` continua sendo autenticação compartilhada, sem usuários individuais, MFA ou trilha auditável por operador.
- `sessionStorage` reduz persistência, mas não protege contra XSS ou comprometimento do navegador.
- Rate limiting não foi implementado: exige estratégia de armazenamento compartilhado/infra adequada ao ambiente serverless.
- Não foram realizados pedidos reais nem alterações de preço em produção.
- Não foi executado teste E2E nem verificação completa de build neste lote.

## Critérios de aceite pendentes
- CI/build e testes.
- E2E do login, atualização de preço válida/inválida e alteração de status.
- Revisão e merge do PR; acompanhamento da implantação.


## Correção da incompatibilidade de IDs — 29/11/2026

A auditoria confirmou que os IDs reais do catálogo são textuais (por exemplo: `baca`, `combo-1`, `tabua`, `x-turquia`). A validação UUID aplicada indistintamente impedia o PATCH legítimo de produtos.

Correção preparada na branch `fix/admin-text-product-ids-2026-11-29`:
- Criado `api/lib/adminValidation.js` com validadores separados.
- Produto: slug ASCII de 1 a 80 caracteres, limitado a letras, números, hífen e underscore; começa por letra/número.
- Pedido: UUID validado separadamente.
- `api/admin.js` seleciona o validador conforme `entity`.
- Preservadas as validações existentes de campos permitidos, um campo por PATCH, preço inteiro de 0 a 1.000.000 centavos, status e respostas sem detalhes internos do Supabase.
- Testes unitários adicionados para IDs reais do catálogo, IDs malformados e UUIDs.

**Estado:** implementação em branch e aguardando CI/revisão via PR. Nenhuma alteração de preço, pedido, segredo ou banco foi realizada.
