# ROADMAP — plataforma digital Turquia Lanches

> Este documento descreve o produto-alvo e a sequência de implantação.
> O estado implementado está em `GUIA.md` e o operacional em `documentacao/PROXIMOS-PASSOS.md`.
> Última atualização de planejamento: **29/11/2026**.
> Supabase é obrigatório para catálogo, preços e pedidos. Esta decisão não é opcional nem depende de o WhatsApp ser suficiente.

## 1. Objetivo do produto

Transformar o site institucional da Turquia Lanches em uma plataforma própria, com portfólio completo, catálogo comercial ativo e fluxo de pedidos persistido.

O cliente deverá conseguir:

1. conhecer a loja, ambiente, localização, canais e informações institucionais;
2. consultar categorias e produtos ativos;
3. visualizar preços oficiais, imagens aprovadas, descrições e opcionais;
4. selecionar produtos e quantidades;
5. montar e revisar uma sacola;
6. escolher entrega ou retirada, conforme modalidades realmente oferecidas;
7. informar os dados necessários;
8. visualizar subtotal, taxa e total calculados com valores oficiais;
9. finalizar e registrar o pedido no Supabase;
10. receber uma referência e resumo;
11. opcionalmente abrir o WhatsApp com o resumo estruturado para comunicação com a loja.

O sistema não deve alegar pagamento realizado, pedido aceito pela loja ou mensagem enviada sem confirmação técnica correspondente.

## 2. Decisões arquiteturais obrigatórias

| Tema | Decisão |
|---|---|
| Banco | Supabase PostgreSQL |
| Catálogo | Categorias, produtos, preços e disponibilidade persistidos no Supabase |
| Pedidos | Todo pedido finalizado deve ser gravado no Supabase |
| Itens | Salvar snapshots de nome, preço, quantidade e opcionais |
| Autoridade de preço | `public.products.price_cents` no Supabase; nunca o navegador, fallback ou seed |
| Escrita de preço | Exclusivamente pelo painel autenticado `/admin`, via backend autorizado |
| Leitura de preço | Catálogo, sacola, checkout e backend consultam os dados vigentes do Supabase |
| Cálculo final | Backend/RPC consulta o Supabase e recalcula; valores enviados pelo navegador não são confiáveis |
| Atomicidade | Pedido, itens e opcionais em uma transação |
| WhatsApp | Canal complementar após persistência, nunca armazenamento principal |
| Backend | Funções server-side da Vercel |
| Segredos | Somente variáveis server-side protegidas na Vercel |
| Autenticação do cliente | Fora do MVP |
| Administração inicial | `/admin` + `ADMIN_TOKEN` (painel próprio já existe) |
| Pagamento online | Fora do MVP até contratação e integração de gateway |
| Marketplace | Não reintroduzir iFood ou outro marketplace sem decisão explícita |

### Regra inviolável de preços

1. O Supabase é a única fonte oficial e persistente de preços: `public.products.price_cents`.
2. O painel `/admin` é o único canal da plataforma autorizado a modificar preços. A autorização deve ser validada no backend, não apenas pela presença/ausência de botões na interface.
3. O painel lê o valor atual do Supabase e, quando o operador autorizado salva uma alteração, envia a mudança ao backend, que grava no Supabase.
4. Catálogo, sacola, checkout e demais telas são somente leitores. Não podem editar preços nem manter uma segunda tabela de preços oficiais.
5. Seeds, fixtures e fallback local não podem sobrescrever nem ser apresentados como preços comerciais oficiais.
6. Se não for possível confirmar o catálogo/preço no Supabase, o sistema pode exibir estado de contingência claramente identificado, mas deve bloquear a finalização do pedido até validar os valores no servidor.
7. A API/RPC de pedidos deve ignorar qualquer preço, subtotal, taxa ou total enviado pelo navegador e recalcular com dados atuais do Supabase.
8. O preço histórico gravado em `order_items.unit_price_cents` permanece imutável quando o preço do produto mudar.

Nenhum acesso público direto, endpoint de catálogo ou endpoint de pedidos pode receber permissão de escrita de preço. A chave `service_role` permanece exclusivamente no servidor e não é uma autorização genérica para expor operações administrativas.

## 3. Estado conhecido em 29/11/2026

O estado implementado deve ser confirmado em `GUIA.md` e na auditoria de banco antes de qualquer execução.

- As fases técnicas 0–8 do MVP possuem implementação, mas a prontidão comercial e de segurança ainda depende dos itens deste roadmap.
- `POST /api/orders` e RPC `create_order` já foram identificados como funcionais em produção.
- O painel `/admin` já possui fluxo de edição de preço via `PATCH /api/admin`.
- O Supabase permanece como fonte de preço; a exclusividade de escrita pelo painel precisa ser reforçada por permissões e políticas no banco/backend.
- Na auditoria de 29/11/2026, os 18 produtos ativos estavam com `price_cents = 1412` (R$ 14,12), valor fictício de teste autorizado, não preço comercial oficial.
- Um pedido histórico existente preservava seu snapshot de preço (R$ 29,90 no item), sem divergência matemática entre subtotal, taxa e total. Não reescrever histórico.
- `ADMIN_TOKEN` permanece fora do escopo deste ciclo e não deve ser alterado.
- A build e os fluxos visuais de produção não foram integralmente testados no navegador durante a auditoria do banco.

## 4. Bloqueios comerciais

A fase dependente não começa enquanto a decisão correspondente não estiver confirmada pela loja.

| ID | Informação/decisão | Fases afetadas | Regra |
|---|---|---|---|
| D1 | Catálogo oficial: nomes, categorias, descrições, fotos e preços | 1–2 | Não vender itens ou preços de demonstração |
| D2 | Opcionais, tamanhos, complementos e acréscimos | 2–3 | Só cadastrar o que existir e tiver preço confirmado |
| D3 | Entrega, retirada ou ambas | 4 | Não presumir modalidade |
| D4 | Área atendida, bairros/raio, taxa, pedido mínimo e prazo | 4 | Não calcular nem prometer entrega sem regra oficial |
| D5 | WhatsApp que receberá o resumo do pedido | 5 | Confirmar canal e formato operacional |
| D6 | Pagamento aceito e momento do pagamento | 5 | Não mostrar opção não confirmada |
| D7 | Horários em que o sistema aceita pedidos e exceções | 4–5 | Horário comercial publicado não equivale automaticamente a janela de pedidos |
| D8 | Responsável e processo de atualização do catálogo | 1 e 7 | Definir responsável; alteração de preço exclusivamente pelo painel `/admin` |
| D9 | Dados obrigatórios do cliente e política de privacidade/retenção | 4–5 | Minimização de dados e finalidade explícita |
| D10 | Projeto Supabase, ambientes e responsáveis pelo acesso | 0–1 | Separar desenvolvimento e produção; nunca compartilhar service role |

A lista detalhada está em `documentacao/DECISOES-PENDENTES.md`.

## 5. Fases de implantação

| Fase | Entrega | Dependências / bloqueios | Status |
|---|---|---|---|
| 0 | Alinhamento documental, inventário técnico, confirmação de ambiente e decisões | — | Concluída |
| 1 | Projeto Supabase, schema inicial, RLS, migrations e configuração segura dos ambientes | D10 | Fundação implementada; hardening pendente conforme seção 13 |
| 2 | Catálogo real vindo do Supabase | D1, D2, D8 | Parcial; leitura implementada, fallback e bloqueio de preço provisório precisam de correção |
| 3 | Sacola, quantidades, opcionais e resumo calculado | Fase 2; D2 | Implementado; validar consistência com catálogo remoto e indisponibilidade |
| 4 | Dados do cliente, entrega, validação de área, taxa, total | D3, D4, D7, D9 | Parcial; validação geográfica real da zona ainda precisa ser avaliada |
| 5 | Endpoint server-side de finalização e gravação transacional | Fases 1–4 | Implementado; manter recálculo exclusivo no servidor e testar adulteração |
| 6 | Confirmação + WhatsApp opcional pós-persistência | Fase 5; D5 | Aceite técnico registrado no código; QA integrado pendente |
| 7 | Operação do catálogo e acompanhamento de pedidos (`/admin`) | D8 | Painel funcional; reforçar autorização exclusiva para escrita de preço |
| 8 | QA, segurança, lançamento gradual | Fases anteriores | Em aberto; não declarar pronto até cumprir critérios da seção 13 |

## 6–9. Modelo de dados, segurança, estados e critérios de qualidade

As definições de arquitetura permanecem válidas, complementadas pelas regras de segurança, preços e integridade da seção 13. Em caso de conflito, prevalecem as regras mais restritivas da seção 2 e os critérios de aceite da seção 13.

## 10. Próximos passos

A sequência técnica não deve ser considerada concluída apenas porque o fluxo principal está implementado. A auditoria de 29/11 identificou pendências de segurança, divergência de fallback, histórico de migrações e validações complementares.

### Prioridade imediata

1. Registrar e executar o plano de correção da seção 13 em PRs/lotes pequenos.
2. Não executar `supabase db push`, `migration repair` ou seed até reconciliar o histórico remoto e os arquivos versionados.
3. Corrigir o fallback local e bloquear checkout quando o preço não estiver confirmado no Supabase.
4. Reforçar a exclusividade do painel administrativo como único canal autorizado a modificar `products.price_cents`.
5. Validar idempotência com retry explícito da mesma `idempotency_key`.

### Comercial

1. Coletar da loja a lista oficial de preços (em reais).
2. Aplicar alterações somente pelo painel `/admin`.
3. Confirmar propagação em cardápio, sacola, checkout e cálculo do servidor.
4. Não usar SQL, Table Editor, seed ou endpoint público como caminho operacional de alteração de preços.
5. Só então considerar o catálogo oficial para lançamento.

### Lançamento e pós-MVP

- Assinar `documentacao/CHECKLIST-LANCAMENTO.md`.
- Treinar operador no fluxo (pedido no painel + WhatsApp).
- Monitorar falhas de `POST /api/orders`.
- Completar fotos oficiais e opcionais somente após decisões comerciais.
- Manter `ADMIN_TOKEN` fora do escopo deste ciclo, conforme decisão explícita já registrada.

## 11. Fora do MVP

- Aplicativo nativo.
- Login obrigatório do cliente.
- Programa de fidelidade.
- Integração com iFood ou marketplace.
- Pagamento online sem gateway contratado.
- Rastreamento de motoboy.
- Gestão de estoque avançada.
- Automação de WhatsApp Business/API sem decisão e contratação específicas.

## 12. Regra de avanço

Não pular fases por conveniência. Uma fase pode ser dividida em PRs menores, mas não pode ser declarada concluída sem critérios de aceite, testes e evidências. Se uma decisão comercial estiver pendente, implementar apenas o que não dependa dela e manter a funcionalidade bloqueada em produção.

## 13. Plano de correção pós-auditoria do banco — 29/11/2026

**Status:** planejado; nenhuma correção de banco, código ou migração foi executada como parte da auditoria. Esta seção registra o escopo autorizado para planejamento, não declara as correções implementadas.

### 13.1 Diagnóstico confirmado

#### Segurança e privilégios

- RLS está habilitado nas sete tabelas públicas.
- As tabelas de catálogo possuem políticas de leitura com predicado amplo (`true`), permitindo leitura de registros que deveriam permanecer ocultos/inativos.
- As tabelas `orders` e `order_items` não possuem políticas de leitura/escrita para usuários públicos; o backend privilegiado é o caminho esperado.
- Os papéis `anon` e `authenticated` possuem concessões SQL amplas nas tabelas públicas, incluindo privilégios desnecessários como `TRUNCATE`. RLS não substitui a remoção desses privilégios de tabela.
- Há privilégios padrão amplos para tabelas futuras. A correção precisa tratar privilégios existentes e default privileges dos papéis que criam objetos.
- Não foi demonstrado que exista uma rota REST pública que execute `TRUNCATE`; o achado é uma concessão excessiva no banco que deve ser removida, não evidência de que visitantes já consigam apagar tabelas por uma chamada comum.
- A função `create_order` é `SECURITY DEFINER` e seu EXECUTE está restrito a `service_role`, conforme esperado para o fluxo server-side.
- A função `handle_updated_at` ainda aparece no advisor por configuração de `search_path` não fixada.

#### Integridade e performance

- Faltam índices nas referências `product_option_groups.product_id` e `product_options.group_id`.
- O advisor também apontou índices não utilizados; não remover índices sem evidência, pois o volume atual é pequeno.
- `orders.order_number` não possui restrição de unicidade identificada; verificar duplicatas e intenção do campo antes de adicionar constraint.
- Grupos e opções de produtos estão vazios. Antes de habilitar opcionais comercialmente, implementar validação de seleção mínima/máxima na RPC.
- A RPC valida que a zona de entrega está ativa, mas não comprova que o endereço informado está dentro do raio escolhido. Confirmar regra operacional e implementar validação geográfica se o raio for uma promessa comercial.

#### Divergência entre banco, fallback e migrações

- O Supabase tinha 18 produtos ativos com preço de teste de R$ 14,12 cada na data da auditoria.
- O fallback em `src/hooks/useCatalog.js` usa preços provisórios de R$ 29,90 e contém somente nove produtos.
- O estado provisório pode chegar ao checkout sem bloqueio suficiente. Isso pode fazer a interface mostrar um valor e a RPC gravar outro, pois a RPC recalcula com o Supabase.
- O arquivo `supabase/migrations/20261128120000_align_products_menu_seed.sql` contém UPSERTs que definem `price_cents = 2990` em conflitos para nove produtos. Executá-lo pode sobrescrever preços atualizados pelo administrador.
- O histórico de migrações remoto diverge dos nomes/versões presentes no repositório. Existe migração remota de correção de `handle_updated_at` que não corresponde a um arquivo local equivalente; a migração local de alinhamento de seed não aparece no histórico remoto.
- A auditoria não inspecionou valores de segredos na Vercel nem realizou teste visual completo no navegador. Não considerar essas áreas validadas.

### 13.2 Plano de execução por lotes

#### Lote A — hardening de privilégios e RLS

1. Reinspecionar grants, RLS, policies e default privileges no ambiente de produção imediatamente antes da mudança.
2. Remover de `anon` e `authenticated` privilégios de escrita e administrativos que não sejam necessários, incluindo `TRUNCATE`.
3. Conceder somente SELECT nas tabelas públicas de catálogo que precisam ser lidas pelo visitante.
4. Remover acesso público direto a `orders` e `order_items`.
5. Restringir policies de catálogo para categorias/produtos/opções ativos e relações válidas.
6. Corrigir default privileges para impedir que novas tabelas herdem grants excessivos.
7. Preservar o acesso server-side necessário a `service_role` e testar o fluxo administrativo e de pedidos.
8. Confirmar com consultas de privilégio que `anon` e `authenticated` não conseguem escrever, truncar ou ler pedidos.

**Aceite:** leitura pública somente do catálogo permitido; nenhuma escrita pública; pedidos privados; backend continua operando.

#### Lote B — exclusividade de escrita de preço pelo painel `/admin`

1. Mapear todas as rotas, RPCs, funções, policies e grants que possam alterar `products.price_cents`.
2. Garantir que apenas a operação administrativa autenticada em `/admin`, passando pelo backend autorizado, possa atualizar esse campo.
3. Validar a autorização no servidor; não confiar em controles visuais do frontend.
4. Garantir que endpoints de catálogo e pedidos sejam somente leitura quanto a preço.
5. Manter a chave `service_role` apenas no servidor e limitar as operações que a utilizam.
6. Registrar responsável/data da alteração em trilha de auditoria, se o modelo atual permitir sem ampliar desnecessariamente o escopo.
7. Testar tentativa de escrita por anon, authenticated, endpoint público e payload adulterado.

**Aceite:** alteração autorizada pelo painel atualiza `public.products.price_cents`; todos os demais caminhos de cliente são incapazes de alterá-lo. O painel não mantém cópia própria como fonte oficial.

#### Lote C — catálogo, fallback e checkout

1. Revisar `src/hooks/useCatalog.js`, `src/services/catalog.js`, `src/lib/quoteCart.js` e `src/pages/CheckoutPage.jsx`.
2. Preservar fallback de interface somente se necessário para contingência, identificando-o explicitamente como provisório e não comercial.
3. Não tratar R$ 29,90, R$ 14,12 ou qualquer valor fixo em código como preço oficial.
4. Bloquear a finalização enquanto o catálogo/preço atual não tiver sido confirmado no Supabase.
5. Garantir que o catálogo completo venha do Supabase e que carrinho/checkout usem os valores retornados pela fonte remota.
6. Quando o Supabase voltar, atualizar o catálogo e exigir revisão do resumo antes de concluir se os preços mudaram.

**Aceite:** com Supabase disponível, todos os preços vêm do banco; com Supabase indisponível ou catálogo provisório, nenhuma compra é finalizada com preço não confirmado.

#### Lote D — proteção do pedido e snapshots

1. Revisar endpoint `POST /api/orders` e RPC `create_order`.
2. Confirmar que o cliente envia IDs e quantidades, nunca valores comerciais confiáveis.
3. Recalcular no servidor preço unitário, subtotal, taxa e total usando o estado atual do Supabase.
4. Preservar snapshots em `order_items` para que alterações futuras não modifiquem pedidos históricos.
5. Testar adulteração de preço/totais, produto inativo, produto inexistente, indisponibilidade do banco e retry idempotente.

**Aceite:** pedido novo usa preço do Supabase no instante da criação; adulteração do navegador não altera cobrança; pedidos anteriores permanecem intactos.

#### Lote E — reconciliação de migrações e seeds

1. Comparar novamente histórico remoto e arquivos locais de migração, identificando versão, conteúdo e efeito de cada divergência.
2. Não executar `supabase db push`, `migration repair`, reset ou seed até produzir uma reconciliação explícita.
3. Corrigir `20261128120000_align_products_menu_seed.sql` para que seed cadastral não sobrescreva `price_cents` em conflito.
4. Se for necessário inserir produtos novos, definir preço inicial somente no fluxo de cadastro autorizado e sem sobrescrever preços já administrados.
5. Reconciliar a migração de `create_order`, a migração de grants e a configuração de `handle_updated_at` sem reexecutar alterações já aplicadas.
6. Documentar a estratégia de aplicação e rollback antes de qualquer mudança remota.

**Aceite:** histórico local/remoto reconciliado, migrações reproduzíveis e execução de seed não altera preço definido pelo admin.

#### Lote F — integridade e melhorias complementares

1. Criar índices para as FKs de grupos/opções após confirmar schema e plano de consulta.
2. Verificar duplicatas de `orders.order_number`; só então adicionar constraint/índice único se o campo for identificador único por contrato.
3. Corrigir `search_path` de `handle_updated_at` e confirmar que o advisor deixa de apontar o problema.
4. Implementar regras min/max de opcionais antes de ativá-los.
5. Decidir se o raio de entrega precisa de geocodificação/distância real; não declarar validação geográfica enquanto ela não existir.
6. Não remover índices apenas porque o advisor os classifica como não utilizados sem medir impacto.

**Aceite:** constraints e índices correspondem ao uso real, sem perda de dados nem regressão no fluxo.

#### Lote G — validação integrada e lançamento

1. Executar lint, testes unitários, integração, build e E2E disponíveis no projeto.
2. Validar desktop e mobile, incluindo 390 px e 1280 px, além de teclado, acessibilidade, console e overflow.
3. Alterar preço de um produto pelo painel e confirmar persistência no Supabase.
4. Consultar catálogo em nova sessão e confirmar o preço atualizado.
5. Testar sacola e checkout com o mesmo valor.
6. Enviar payload adulterado e comprovar que o backend ignora preços do cliente.
7. Testar indisponibilidade do Supabase e comprovar bloqueio do checkout.
8. Confirmar que pedido histórico não muda após alteração do preço.
9. Criar pedido de teste somente com autorização explícita; não criar pedido real como parte automática da validação.
10. Atualizar `GUIA.md`, checklist de lançamento e este roadmap com evidências e status real.

**Aceite:** todos os critérios críticos passam e as evidências ficam registradas antes de assinar o checklist de lançamento.

### 13.3 Critérios globais obrigatórios

| Cenário | Resultado exigido |
|---|---|
| Admin autenticado altera preço | Backend grava em `products.price_cents` no Supabase |
| Catálogo tenta alterar preço | Bloqueado |
| Checkout tenta alterar preço | Bloqueado |
| Usuário público tenta escrever em tabela de catálogo | Negado |
| Usuário público tenta acessar pedidos/itens | Negado |
| API recebe preço manipulado | Ignora o valor e recalcula pelo Supabase |
| Catálogo remoto está disponível | Preços apresentados vêm do Supabase |
| Supabase/catalogo está indisponível | Checkout bloqueado; fallback não é preço comercial |
| Preço muda depois de pedido concluído | Snapshot histórico preservado |
| Seed/migration é executado | Não sobrescreve preço administrado |
| Nova tabela é criada | Não recebe privilégios públicos excessivos |
| Publicação de nova versão | Não altera preço comercial |

### 13.4 Restrições e proteção de produção

- Não alterar `ADMIN_TOKEN`.
- Não substituir os preços atuais de teste de R$ 14,12 sem autorização.
- Não inventar nem publicar preços comerciais.
- Não apagar produtos, pedidos ou snapshots históricos.
- Não recriar o banco nem executar reset.
- Não aplicar migração ou seed sem reconciliação e revisão de impacto.
- Não remover fallback antes de garantir contingência segura; preservar a interface se necessário, mas bloquear compra com preço não confirmado.
- Não criar pedido real sem autorização explícita.
- Fazer cada lote em PR pequeno, com revisão do diff e evidências.
- Não declarar lote concluído apenas por inspeção estática; executar os testes aplicáveis.

### 13.5 Ordem de execução

1. Lote A — hardening de privilégios e RLS.
2. Lote B — exclusividade de escrita de preço pelo painel.
3. Lote C — catálogo, fallback e checkout.
4. Lote D — proteção do pedido e snapshots.
5. Lote E — reconciliação de migrações e seeds.
6. Lote F — integridade e melhorias complementares.
7. Lote G — validação integrada e lançamento.

A ordem pode ser ajustada somente se uma dependência técnica comprovada exigir, mantendo os critérios de segurança e a regra de fonte única de preços.

## 14. Fora do escopo e salvaguardas

- Aplicativo nativo, login obrigatório do cliente, fidelidade, marketplace, pagamento online sem gateway, rastreamento de motoboy, estoque avançado e automação WhatsApp/API continuam fora do MVP.
- `ADMIN_TOKEN` permanece fora do escopo deste ciclo, por decisão explícita.
- O planejamento não autoriza execução destrutiva ou alteração de dados comerciais sem autorização específica.


---

## 15. Plano de execução vigente — 11/12/2026 (BRT)

O estado de produção mudou desde os checkpoints históricos deste roadmap. Para evitar que os status antigos sejam interpretados como atuais, o plano operacional canônico passou a ser [documentacao/PLANO-EXECUCAO-2026-12-11.md](documentacao/PLANO-EXECUCAO-2026-12-11.md).

### Estado resumido

- Código principal: implementações de catálogo, checkout, API de pedidos, snapshots e painel administrativo presentes na main auditada.
- Vercel: produção READY; homepage HTTP 200.
- `/api/health`: 200 de liveness, não readiness do banco.
- Supabase: retornou INACTIVE na consulta de 11/12/2026 (BRT); integração remota não revalidada.
- PR #92: aberta, com findings pendentes sobre allowlist de tabelas de pedidos e default ACL do `supabase_admin`.
- Comercial: preços/dados reais aguardam confirmação da loja.

### Ordem obrigatória para retomar o roadmap

1. P0: reativar e auditar o Supabase existente, preservando dados e sem reset.
2. P1: corrigir PR #92 e validar Data API, grants e RLS sem expor pedidos ao público.
3. P2: executar testes integrados de catálogo, checkout, pedidos, snapshots, idempotência e admin.
4. P3: confirmar os dados comerciais e operacionais com a loja.
5. P4: consolidar documentação e evidências.
6. P5: QA final, piloto autorizado e aceite formal.

Não marcar as fases 1–8 como comercialmente concluídas apenas porque as rotas ou funções existem. Deployment READY e CI verde não provam conectividade do Supabase. Não executar migrations, seeds, reset ou reparos até concluir P0 e produzir plano específico de mudança.


---

## 16. Execução P0 — revalidação de 12/12/2026

O Supabase está `ACTIVE_HEALTHY`, com oito tabelas, RLS habilitado e dados preservados (5 categorias, 18 produtos, 3 zonas, 1 pedido e 1 item). Grants efetivos para clientes foram verificados sem acesso direto às tabelas de pedidos e sem escrita pública no catálogo.

O P0 ainda não está concluído: migration ledger remoto diverge dos arquivos versionados; default ACL de `supabase_admin` mantém risco para objetos futuros; branch Supabase `main` apresenta `MIGRATIONS_FAILED` com preview status `ACTIVE_HEALTHY`. A auditoria está em `documentacao/AUDITORIA-SUPABASE-P0-2026-12-12.md`.

Não executar `db push`, `migration repair`, reset, rebase ou migrations até reconciliar o histórico e resolver/documentar os riscos. P1 segue bloqueado.
