# Auditoria Lote B: painel administrativo

**Escopo:** API `/api/admin` e interface `/admin`.  
**Objetivo:** validar autenticação já existente e limitar os payloads de atualização autorizados.

## Alterações
- API exige UUID válido para identificadores de produto e pedido.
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
