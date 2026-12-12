# Checklist de prontidão e lançamento — Turquia Lanches

**Atualizado:** 11/12/2026 (BRT).  
**Plano de referência:** [PLANO-EXECUCAO-2026-12-11.md](PLANO-EXECUCAO-2026-12-11.md).

Marcar somente após evidência verificável. Deployment READY não equivale a prontidão integrada. Assinatura da loja é obrigatória para aceite comercial.

## Gate P0 — Supabase

- [x] Projeto existente `turquia-lanches` está ACTIVE_HEALTHY na consulta de 12/12.
- [ ] Status `ACTIVE_HEALTHY` confirmado.
- [x] Oito tabelas esperadas inventariadas.
- [ ] Migrations locais/remotas reconciliadas por versão e efeito.
- [ ] Dados e pedidos históricos preservados.
- [x] RLS e policies inventariados; três tabelas de pedidos sem policies públicas, conforme desenho.
- [x] Grants efetivos anon/authenticated verificados; sem escrita pública no catálogo e sem acesso direto às tabelas de pedidos.
- [x] Tabelas `orders`, `order_items`, `order_item_options` sem grants diretos para anon/authenticated.
- [x] Funções, SECURITY DEFINER, EXECUTE e search_path inventariados.
- [ ] Default ACL de `supabase_admin` corrigido por sessão administrativa autorizada ou risco formalmente aceito. Risco confirmado em 12/12.
- [x] Advisors revisados; sem findings warning/critical. Findings informativos registrados.

## Gate P1 — Data API / PR #92

- [ ] Findings de revisão resolvidos.
- [ ] Allowlist contempla as oito tabelas usadas pela aplicação.
- [ ] RPC `create_order(jsonb)` exposta conforme necessidade.
- [ ] `handle_updated_at()` não exposta.
- [ ] Auto-exposure permanece desativada.
- [ ] Exposição de schema não foi confundida com concessão de privilégios.
- [ ] Visitante não consegue ler nem alterar pedidos.
- [ ] CI, preview e revisão aprovados antes do merge.

## Gate P2 — Integração

- [ ] Catálogo remoto carrega categorias, produtos e disponibilidade.
- [ ] Falha do Supabase bloqueia checkout com preço provisório.
- [ ] Preço, taxa e total são recalculados no servidor.
- [ ] Payload com preço adulterado não altera total.
- [ ] Opcionais, limites e snapshots funcionam.
- [ ] Pedidos antigos sem opcionais continuam renderizando.
- [ ] Retry idempotente não duplica pedidos.
- [ ] Admin exige token válido e lê pedidos/snapshots corretamente.
- [ ] Alteração administrativa de preço persiste no Supabase.
- [ ] Falha/timeout não gera falsa confirmação.
- [ ] Readiness check testa Supabase; health liveness continua separado.
- [ ] Smoke API e E2E aprovados em Preview.
- [ ] Teste de produção só após autorização operacional.

## Gate P3 — Comercial e loja

- [ ] Produtos, descrições, categorias e fotos reais confirmados.
- [ ] Preços oficiais aprovados e cadastrados pelo fluxo autorizado.
- [ ] Nenhum preço de teste (incluindo R$ 14,12) publicado.
- [ ] Opcionais e acréscimos confirmados; não há dados fictícios.
- [ ] Zonas, raio, taxa, pedido mínimo e regra de endereço confirmados.
- [ ] WhatsApp oficial confirmado e testado.
- [ ] Formas de pagamento confirmadas.
- [ ] Regra de horário e aceite confirmada.
- [ ] Aviso de privacidade, finalidade e retenção definidos.
- [ ] Responsável pela operação e tratamento dos pedidos definido.

## Gate P4/P5 — Qualidade e lançamento

- [ ] Documentação canônica sincronizada.
- [ ] `npm run check` aprovado.
- [ ] `npm run test:e2e` aprovado.
- [ ] `npm run audit:demo-leak` aprovado.
- [ ] Build e deployment de produção verificados.
- [ ] Mobile (~390 px) e desktop (~1280 px) sem overflow crítico.
- [ ] Teclado, acessibilidade e console verificados.
- [ ] Rollback documentado.
- [ ] Operador treinado.
- [ ] Piloto executado com autorização.
- [ ] Pedido piloto conferido no Supabase e no admin.
- [ ] Loja aprovou o funcionamento e assinou o aceite.

## Estado na auditoria de 11/12/2026 (BRT)

- [x] GitHub acessível e branch main identificada.
- [x] Vercel deployment READY e homepage HTTP 200.
- [x] `/api/health` HTTP 200 (somente liveness).
- [x] `/api/admin` sem token retorna HTTP 401.
- [x] Supabase ativo: ACTIVE_HEALTHY em 12/12; dados preservados.
- [ ] PR #92 pronta para merge: dois findings ainda pendentes.
- [ ] Integração ponta a ponta: ainda não testada; migration drift e P1 pendentes.
- [ ] Lançamento comercial: bloqueado.

**Aceite da loja:** ____________________  **Data:** __________  
**Responsável técnico:** _______________  **Data:** __________
