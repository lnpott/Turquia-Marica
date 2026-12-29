# Checklist de lançamento — Turquia Lanches

> Gate de lançamento, sincronizado ao ROADMAP em 28/12/2026 (BRT). Marcar somente após executar e registrar evidência. Aceite comercial explícito da loja é obrigatório.

## Estado atual
- [x] Supabase principal ACTIVE_HEALTHY e PostgreSQL 17.12 verificados em 28/12/2026.
- [x] Oito tabelas esperadas presentes e RLS habilitado nas oito.
- [x] 11 migrations remotas listadas pelo Supabase.
- [x] Contagens read-only verificadas: 5 categorias, 18 produtos, 3 zonas, 1 pedido e 1 item histórico; grupos/opções sem registros.
- [x] Production Vercel deployment READY associado ao SHA `35fa593` observado em main.
- [x] Checkout Production documentado como desativado.
- [ ] Preços reais aprovados pela loja. R$ 14,12 continua dado de teste.
- [ ] Validação autenticada completa do painel e CRUD persistente.
- [ ] Validação ponta a ponta do catálogo, sacola, pedido e fluxo administrativo.
- [ ] Aceite comercial e operacional formal.

## Segurança e infraestrutura
- [ ] Revalidar grants, policies, funções e privilégios efetivos para `anon`, `authenticated` e `service_role`.
- [ ] Resolver default ACL residual de `supabase_admin` por via administrativa suportada, ou registrar aceite formal do risco e controle compensatório.
- [ ] Confirmar isolamento do banco de Preview antes de teste que crie ou altere pedido.
- [ ] Confirmar gates de checkout desativados em Production.
- [ ] Confirmar ausência de segredos no frontend, logs, documentação e Git.
- [ ] Confirmar rollback aplicável e documentado; não declarar testado sem executar.

## Testes integrados da aplicação
- [ ] Catálogo remoto carrega sem fallback comercial local e apresenta estado de erro/indisponibilidade corretamente.
- [ ] Preço e total são recalculados/validados no servidor; payload adulterado é rejeitado ou ignorado.
- [ ] Sacola reflete atualização de catálogo e trata item/preço alterado.
- [ ] Checkout bloqueia enquanto gates ou dados não estão aprovados.
- [ ] Opcionais, limites, snapshots e integridade dos itens validados.
- [ ] Idempotência/replay sem pedido duplicado.
- [ ] Erro/timeout de Supabase não gera falsa confirmação.
- [ ] Testes unitários, lint, build e E2E executados na revisão candidata; resultados registrados.
- [ ] Smoke visual mobile e desktop sem regressão crítica.

## Painel administrativo autenticado
- [ ] Sem token: acesso negado (401/API conforme contrato).
- [ ] Token inválido/expirado: acesso negado sem sessão privilegiada.
- [ ] Token válido: login e leitura autorizada confirmados sem expor o token.
- [ ] CRUD controlado de produto validado com persistência e reversão segura.
- [ ] CRUD controlado de grupos/opções validado com persistência.
- [ ] CRUD de zona/entrega validado com persistência.
- [ ] Transições válidas de pedido aceitas e inválidas rejeitadas.
- [ ] Vitrine atualiza após mudança administrativa e preço do carrinho permanece correto.
- [ ] Logout e sessão expirada validados.
- [ ] Nenhuma alteração de pedido real ou dado comercial sem autorização.

## Dados e operação comercial
- [ ] Catálogo, categorias, fotos, descrições e preços confirmados pela loja.
- [ ] Opcionais, tamanhos e complementos definidos e aprovados.
- [ ] Zonas, raio, taxas e regras de entrega confirmados.
- [ ] Horários, dias de funcionamento e janela de pedido confirmados.
- [ ] WhatsApp, confirmação do pedido e comunicação com cliente aprovados.
- [ ] Pagamentos na entrega e procedimento de troco/Pix/cartão confirmados.
- [ ] Política de privacidade e dados coletados aprovada.
- [ ] Operador treinado no painel e transições de pedido.

## Piloto e lançamento
- [ ] Ambiente de teste isolado confirmado.
- [ ] Piloto controlado autorizado e registrado.
- [ ] Pedido de teste persistido e conferido, sem afetar dados reais.
- [ ] Pedido aparece corretamente no painel e fluxo WhatsApp foi verificado.
- [ ] Rollback conhecido e validado.
- [ ] Aceite formal da loja registrado com responsável e data.
- [ ] Habilitação dos gates autorizada, executada e verificada.
- [ ] Lançamento controlado autorizado e registrado.

**Assinatura/aceite da loja:** ____________________  **Data:** __________

**Responsável técnico:** ____________________  **Data:** __________

## Regra de evidência
Cada item só pode ser marcado após validação efetiva. A intenção, código presente, CI verde ou deployment READY não substituem teste funcional. Registrar execução, agente executor, resultado e evidência em `documentacao/REGISTRO-OPERACIONAL.md`; status e ordem ficam no `ROADMAP.md`.
