# ROADMAP — Turquia Lanches

> Estado real + plano ordenado de execução.  
> Atualizado em: 13/12/2026 (BRT).  
> Plano detalhado e auditoria cruzada: [TURQUIA ALIGNMENT](documentacao/TURQUIA-ALIGNMENT.md).

## Estado atual (revalidado)

| Item | Evidência |
|---|---|
| GitHub main | 81bf65e80b96d43e8f70e0e32d1161db3941d4a9 |
| Última PR integrada | #115, documentação oficial, merged |
| Vercel Production | dpl_FFjP4r3hWAK4oDzgazp6RoEBHYCy, READY, mesmo commit da main |
| Runtime Vercel | Node 22.x; função em gru1 |
| Supabase | turquia-lanches, ACTIVE_HEALTHY, PostgreSQL 17.12 |
| Migrations | 11 remotas e 11 arquivos locais correspondentes |
| Dados | 18 produtos, 5 categorias, 3 zonas, 1 pedido histórico |
| Preços | 18 produtos em 1412 centavos (R$ 14,12), dados de teste |
| Checkout Production | VITE_CHECKOUT_ENABLED=false e CHECKOUT_ENABLED=false |
| Issue administrativa | #114 aberta; prioridades precisam respeitar os gates P0 deste plano |

**Importante:** Production READY e migrations alinhadas não significam validação funcional ponta a ponta. O painel ainda não foi validado com credencial legítima e PATCH real controlado. Nenhum preço de teste é comercial.

## Bloqueios confirmados

1. Default ACL de objetos futuros criados por supabase_admin em public continua amplo para anon, authenticated e service_role. A sessão atual não possui membership dessa role.
2. service_role mantém DELETE e TRUNCATE nas três tabelas de pedidos; INSERT direto permanece false.
3. Isolamento do Supabase Preview não foi comprovado. Variáveis existem, mas os valores não foram expostos nem usados para inferir o projeto de destino.
4. O admin implementa leitura, atualização de preço/status de produto e status de pedido, mas não CRUD completo do catálogo.
5. A loja ainda não confirmou preços oficiais, opcionais, taxas, zonas, horários e aceite operacional.

## Ordem de execução

### P0 — Infraestrutura, privilégios e segurança
- [ ] Corrigir default ACL de supabase_admin por caminho administrativo suportado, sem elevação/bypass.
- [ ] Revisar e reduzir DELETE/TRUNCATE de service_role nas tabelas de pedidos, após mapear dependências e rollback.
- [ ] Comprovar isolamento de Preview sem expor segredos.
- [x] Reconciliar ledger de migrations: 11/11 versões e arquivos correspondentes.
- [ ] Confirmar read-after-write da pausa de Preview deployments na Vercel antes de abrir janela de testes.
- [x] Preservar os gates de checkout de Production em false (ambos lidos como false na Vercel).

### P1 — Validação controlada do admin (issue #114)
Somente após os gates P0 aplicáveis:
- [ ] GET autenticado de pedidos e produtos.
- [ ] PATCH de status/disponibilidade/preço em fixture isolada e autorizada.
- [ ] Confirmar persistência no Supabase e sincronização visual da vitrine.
- [ ] Validar logout, token inválido/expirado, 401/5xx e concorrência.
- [ ] Registrar evidências sem credenciais, dados pessoais ou preço comercial de teste.

### P2 — Completar o painel administrativo
- [ ] CRUD de categorias.
- [ ] Cadastro/edição completa de produtos.
- [ ] Grupos/opções, limites, obrigatoriedade e preços adicionais.
- [ ] Zonas, taxas e limites de entrega.
- [ ] Horários e regras de fechamento.
- [ ] Histórico de pedidos com paginação além dos 50 mais recentes.
- [ ] Auditoria de alterações administrativas.
- [ ] Concorrência e confirmação de ações críticas.

### P3 — Dados comerciais e aceite da loja
- [ ] Confirmar preços e disponibilidade oficiais.
- [ ] Confirmar opcionais, taxas, zonas, limites e horários.
- [ ] Confirmar pagamento, WhatsApp, privacidade e operação.
- [ ] Registrar aceite comercial e operacional.

### P4 — Liberação controlada
- [ ] P0–P3 aceitos com evidências.
- [ ] Testes integrados e segurança revisados.
- [ ] Smoke, acessibilidade, responsividade, observabilidade e rollback aprovados.
- [ ] Reativar os dois gates de checkout somente na janela formalmente aprovada pela loja.

## Regras permanentes

1. Supabase é a fonte única de produtos, preços, zonas e pedidos.
2. products.price_cents é a fonte única de preço.
3. Não publicar R$ 14,12 como preço comercial.
4. Não alterar dados comerciais ou pedidos sem autorização explícita.
5. Não criar pedidos de teste sem isolamento de Preview comprovado.
6. Não executar reset, drop, truncate, migration repair ou reapply especulativo.
7. Não contratar serviços pagos nem fazer upgrade.
8. Tudo que for feito ou não feito deve ser registrado em documentacao/REGISTRO-OPERACIONAL.md.
9. Evidência mais recente prevalece sobre registros históricos, mas o histórico não deve ser apagado.
