# Próximos passos operacionais — Turquia Lanches

> Atualizado em **29/11/2026** após aplicação dos valores fictícios de teste.
> Preços e roteiro de validação: `documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md`.

## Status atual

| Tema | Situação |
|---|---|
| Código fases 2–8 | Implementado e em produção |
| SPA `/admin` | Disponível; edição de preço precisa de validação operacional |
| Sanitização env (`cleanEnv`) | OK (PR #63) |
| `POST /api/orders` | Grava pedidos |
| RPC `create_order` | Funcional em produção |
| Fonte de preço | Supabase (`products.price_cents`) |
| Escrita de preço | Painel `/admin` → PATCH → Supabase |
| Valores de teste | **18 produtos ativos em R$ 14,12**, valor fictício |
| Preços comerciais oficiais | Ainda aguardando definição da loja |
| `ADMIN_TOKEN` | Mantido como configurado, fora do escopo |

## Etapa atual — validar edição e propagação dos preços

1. Acessar [https://turquia-marica.vercel.app/admin](https://turquia-marica.vercel.app/admin).
2. Editar o preço de um produto para outro valor temporário e salvar.
3. Confirmar que o painel mostra o valor salvo.
4. Atualizar o cardápio e conferir que o produto reflete o valor do Supabase.
5. Adicionar o produto à sacola e conferir subtotal e total.
6. Depois do teste, a loja deverá fornecer os preços definitivos dos 18 produtos.
7. Aplicar os valores definitivos pelo painel `/admin` e conferir `products.price_cents`.

O valor R$ 14,12 foi aplicado somente para teste técnico. Não deve ser divulgado nem tratado como preço comercial. A Tábua Mista também está temporariamente em R$ 14,12.

## Demais pendências

### 1. Idempotência

Repetir POST com a mesma `idempotencyKey` e confirmar resposta de replay sem duplicar pedido.

### 2. Comercial restante

| Item | Ação |
|---|---|
| Fotos | Preencher `image_url` |
| Opcionais | Definir nomes e preços antes de cadastrar |
| Zonas/taxas | Conferir `delivery_zones` |
| Treino operador | Painel + WhatsApp |

### 3. Lançamento

Assinar `CHECKLIST-LANCAMENTO.md` após preços comerciais definitivos, validações e treinamento operacional.

## Critério de pronto para operação real

- [x] `/admin` implementado
- [x] Sanitização de env e pedidos gravando
- [x] Fonte única de preços no Supabase
- [x] Valores fictícios de teste aplicados aos 18 produtos
- [ ] Edição de preço validada pelo `/admin`
- [ ] Cardápio e sacola conferidos após edição
- [ ] Preços comerciais definitivos aplicados
- [ ] Idempotência validada com retry
- [ ] Checklist assinado
- [ ] Operador treinado

**Nota:** `ADMIN_TOKEN` permanece inalterado, por decisão explícita.

## Referências

- `documentacao/PRECOS-FONTE-UNICA-E-HANDOFF.md` — inventário e validação de preços
- `ROADMAP.md`
- `GUIA.md`
- `documentacao/CHECKLIST-LANCAMENTO.md`
- `documentacao/OPERACAO-ADMIN.md`
