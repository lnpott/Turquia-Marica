# Checklist de lançamento — Turquia Lanches

> Sincronizado com ROADMAP em 28/12/2026 (BRT). Marcar somente com evidência. Assinatura/aceite comercial da loja é obrigatório.


> 

## Infraestrutura e segurança

- [x] Supabase principal `ACTIVE_HEALTHY`, PostgreSQL 17.12
- [x] Oito tabelas esperadas presentes e RLS habilitado nas oito
- [x] Migration ledger remoto alinhado aos dez arquivos em `supabase/migrations`
- [x] `create_order(jsonb)` e `INSERT` direto em pedidos bloqueados por kill switch (`20261212025015` / `20261212025308`) até aprovação comercial
- [x] Tabelas de pedidos sem grants/policies diretos para `anon`/`authenticated`
- [x] Vercel Production deployment `READY` (`dpl_ECJRaCDAebB6fHJVs5HAjrCEfBfq`, commit `6a3ebee`; atualização para `main` atual aguarda cota Hobby)
- [x] Variáveis essenciais de produção constam configuradas (valores não lidos)
- [ ] Corrigir default ACL interno de `supabase_admin` por via administrativa suportada
- [x] Validar `GET /api/ready` 200 em Preview
- [x] Confirmar acesso público ao catálogo/entrega pela Data API
- [x] Confirmar acesso backend-only às relações de pedidos pela service role
- [x] Confirmar que cliente anônimo não lê nem altera pedidos (probe HTTP + grants SQL read-only)

## Testes de aplicação

- [x] CI Quality #280: `npm run check` e Playwright E2E success no commit atual de main
- [x] CI Quality #283 da branch de readiness aprovado
- [x] Preview da branch de readiness em estado READY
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

 
## Atualização de gates — 12/12/2026 (BRT)

### Estado após consolidação
- [x] Fonte única de preço definida em `products.price_cents`.
- [x] Painel `/admin` definido como único canal autorizado de edição.
- [x] Vitrine com polling de 15 segundos e atualização por evento após PATCH do painel implementada.
- [x] GitHub `main` no commit `ca475dd`; Quality #347 success.
- [x] Supabase `ACTIVE_HEALTHY`; 18 produtos, 5 categorias, 3 zonas e 1 pedido histórico preservados.
- [x] Vercel Production READY no commit `ca475dd`; Node.js `22.x` configurado no projeto.
- [ ] PATCH autenticado controlado no painel e persistência confirmada.
- [ ] Atualização visual da vitrine confirmada após PATCH real controlado.
- [ ] Região efetiva `gru1` confirmada em deployment posterior.
- [ ] Default ACL residual de `supabase_admin` corrigido por via administrativa suportada.
- [ ] Preços, opcionais, taxas/zonas, horários e operação confirmados pela loja.
- [ ] Aceite comercial e operacional formal registrado.

**Bloqueio:** checkout permanece desativado até que os testes integrados e o aceite comercial estejam concluídos. Os valores atuais de R$ 14,12 são dados de teste e não podem ser tratados como preços oficiais.


 
## Auditoria de segurança e ambientes — 12/12/2026

- [x] Supabase ACTIVE_HEALTHY e ledger remoto com 11 migrations
- [x] RLS habilitado nas oito tabelas
- [x] anon/authenticated sem grants diretos nas tabelas de pedidos
- [x] create_order EXECUTE restrito a service_role; SECURITY DEFINER com search_path vazio
- [x] Production Vercel com gates de checkout false
- [x] Preview Vercel com gates de checkout true identificado e documentado
- [ ] Confirmar que Preview usa projeto Supabase isolado antes de permitir qualquer pedido de teste
- [ ] Corrigir default ACL amplo de supabase_admin por via administrativa suportada
- [ ] Revisar/remover DELETE/TRUNCATE desnecessários de service_role nas tabelas de pedidos
- [ ] Validar PATCH autenticado e sincronização visual do catálogo
- [ ] Confirmar região gru1 em deployment Production futuro
- [ ] Confirmar preços e dados comerciais com a loja

Atenção: não executar pedido de teste no Preview até verificar que o Supabase de destino não é a base principal. A RPC está habilitada para service_role; o bloqueio atual de Production depende dos gates de ambiente.
