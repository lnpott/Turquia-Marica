# Checklist de lançamento — Turquia Lanches

> Atualizado em 11/12/2026 (BRT). Marcar somente com evidência. Assinatura da loja é obrigatória para aceite comercial.

## Infraestrutura e segurança

- [x] Supabase principal `ACTIVE_HEALTHY`, PostgreSQL 17.12
- [x] Oito tabelas esperadas presentes e RLS habilitado nas oito
- [x] Migration ledger remoto alinhado aos oito arquivos em `supabase/migrations`
- [x] `create_order(jsonb)` com EXECUTE apenas para `service_role`
- [x] Tabelas de pedidos sem grants/policies diretos para `anon`/`authenticated`
- [x] Vercel Production deployment `READY` no commit `2d47bb7`
- [x] Variáveis essenciais de produção constam configuradas (valores não lidos)
- [ ] Corrigir default ACL interno de `supabase_admin` por via administrativa suportada
- [ ] Validar `GET /api/ready` em Preview e Production
- [ ] Confirmar acesso público somente ao catálogo/entrega pela Data API
- [ ] Confirmar acesso backend-only às relações de pedidos pela service role
- [ ] Confirmar que cliente anônimo não lê nem altera pedidos

## Testes de aplicação

- [x] CI Quality #280: `npm run check` e Playwright E2E success no commit atual de main
- [ ] CI da branch de readiness aprovado
- [ ] Preview da branch de readiness em estado READY
- [ ] Catálogo remoto carregado no navegador, sem fallback provisório
- [ ] Checkout bloqueia quando preço/catálogo remoto não está confirmado
- [ ] Preço adulterado no payload é ignorado/rejeitado pelo servidor
- [ ] Opcionais, limites e snapshots validados
- [ ] Idempotência/replay sem duplicar pedidos
- [ ] Painel administrativo validado com token válido
- [ ] Atualização administrativa de status/preço validada em ambiente de teste
- [ ] Erro/timeout do Supabase não gera falsa confirmação
- [ ] Smoke visual mobile e desktop sem regressão crítica

## Dados comerciais e operação

- [ ] Preços oficiais confirmados pela loja (valores atuais do banco são dados de teste, R$ 14,12)
- [ ] Produtos/categorias/descrições/fotos confirmados
- [ ] Grupos e opcionais cadastrados e aprovados
- [ ] Zonas, raios e taxas de entrega confirmados
- [ ] Horários e dias de funcionamento confirmados
- [ ] Fluxo de WhatsApp, pagamento e confirmação de pedidos aprovado
- [ ] Política de privacidade e dados coletados aprovada
- [ ] Operador treinado para painel e status de pedidos

## Piloto e lançamento

- [ ] Teste controlado autorizado e registrado
- [ ] Pedido de teste persistido e conferido no banco
- [ ] Pedido aparece corretamente no painel administrativo
- [ ] Rollback conhecido e validado
- [ ] Aceite formal da loja registrado
- [ ] Lançamento controlado autorizado

**Assinatura loja:** ____________________  **Data:** __________

**Responsável técnico:** ____________________  **Data:** __________
