# ROADMAP — Turquia Lanches

> Única fonte operacional para status, prioridades, bloqueios e próximos passos.
> Atualizado após verificação read-only em 28/12/2026 (BRT). Revalidar antes de executar.

## Estado observado

| Área | Evidência / estado |
|---|---|
| GitHub | Repositório `lnpott/Turquia-Marica`, branch `main`, SHA observado `35fa5938c529b662b7684c1aaa1602ad98685a4e` |
| PRs recentes | #118, #119, #120 constam integradas no handoff anterior; código atual no HEAD acima |
| Vercel | Projeto `turquia-marica`; Production deployment `dpl_BQHxcnFpkrgiq6VXjZhG5KkWLNTM` READY e SHA `35fa593` |
| Supabase | `sxpsewnfgpkppqivzvcc`, ACTIVE_HEALTHY, PostgreSQL 17.12, região `sa-east-1` |
| Migrations remotas | 11 registradas |
| Tabelas/RLS | 8 tabelas públicas esperadas, RLS habilitado nas 8 |
| Dados | 5 categorias, 18 produtos, 3 zonas, 1 pedido, 1 item; grupos/opções = 0 |
| Admin | Painel ampliado implementado/publicado; validação autenticada completa pendente |
| Checkout | Desativado em Production; não habilitar sem gates e aceite |
| Preço | R$ 14,12 é valor de teste, não preço comercial |

**Limite da verificação:** estado GitHub, Supabase e deployment consultados diretamente. Não foi executado nesta sessão teste browser autenticado, CRUD real, checkout, pedido ou suíte local de testes. READY não prova integração ponta a ponta.

## Entregue no código

- Site institucional, catálogo remoto e sacola.
- Backend de pedidos/RPC e snapshots/idempotência conforme código.
- Painel administrativo com produtos, opcionais, zonas, pedidos e WhatsApp.
- Validações de status, categoria, image_url e edição administrativa.
- Eventos de atualização de catálogo e gates de checkout.
- Migrations e documentação de segurança versionadas.

## Plano prioritário

### P0 — Validação autenticada do painel
**Estado: A VALIDAR**
- Login com token legítimo, sem expor token em chat, logs ou documentação.
- GET/listagem das áreas administrativas.
- CRUD controlado de produto, grupo/opção e zona, com dados reversíveis.
- Transição de status válida e rejeição de transições inválidas.
- Confirmar persistência no Supabase e atualização da vitrine.
- Logout, token inválido/expirado e autorização negativa.
- Registrar evidência e resultado no REGISTRO.

### P1 — Segurança e ambiente de testes
**Estado: PENDENTE / REVALIDAR**
- Revalidar grants, policies, funções, default ACLs e menor privilégio de service_role.
- Default ACL de `supabase_admin` foi documentado como risco residual; corrigir apenas por caminho administrativo autorizado.
- Confirmar isolamento do Supabase usado por Preview antes de qualquer operação que crie/alter pedido.
- Não executar reset, repair ou reaplicação de migrations por tentativa.
- Fazer mudança de banco apenas com diagnóstico, plano, revisão, autorização e rollback.

### P2 — Integração funcional
**Estado: A VALIDAR**
- Catálogo remoto, preços e estados de indisponibilidade.
- Recalcular total no servidor e rejeitar payload adulterado.
- Opcionais, limites, snapshots e idempotência.
- Erro/timeout sem falsa confirmação.
- Smoke visual mobile/desktop e rotas críticas.
- Testes locais/CI a partir do estado atual; registrar quais foram realmente executados.

### P3 — Dados e aceite comercial
**Estado: BLOQUEADO pela loja**
- Confirmar preços oficiais e catálogo.
- Confirmar opcionais, taxas/zonas, horários, pagamentos, WhatsApp e privacidade.
- Treinar operador e validar procedimento.
- Registrar aceite explícito e responsável.

### P4 — Piloto e lançamento
**Estado: BLOQUEADO**
- Só após P0–P3 e checklist aprovado.
- Teste controlado com ambiente isolado, evidência de persistência, rollback conhecido e autorização.
- Checkout Production só pode ser habilitado após autorização explícita e registro.

## Regras de priorização

- Resolver primeiro segurança e validação integrada; não inserir conteúdo comercial fictício.
- Não tratar tarefa como concluída apenas porque código existe ou deploy está READY.
- Não reabrir funcionalidade já entregue sem bug, evidência de regressão ou requisito novo.
- Próxima tarefa autorizada: P0, validação autenticada completa do Admin, em ambiente/dados controlados.
- Toda execução deve obedecer ao protocolo de `AGENTS.md` e gerar registro antes/depois.

## Histórico e auditorias

Relatórios datados em `documentacao/auditorias/` e documentos legados em `documentacao/historico/` são evidências históricas. Em divergência, revalidar o serviço/código e registrar a nova constatação; não usar status antigos como estado atual.
