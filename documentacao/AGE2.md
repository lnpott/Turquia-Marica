# AGE2 — Auditoria e plano de melhoria do Turquia

> **Objetivo:** convocar agentes/modelos diferentes para ler a documentação anterior, inspecionar o projeto real e propor melhorias de forma independente, sem alterar absolutamente nada.
>
> **Modo obrigatório: READ-ONLY / SUGESTÕES SOMENTE.**
> Nenhum arquivo, código, documentação existente, configuração, banco de dados, migration, serviço, branch ou deployment pode ser alterado durante esta revisão. Não criar commits, PRs ou deploys. A única alteração autorizada nesta etapa foi adicionar este roteiro AGE2.

## 1. Leitura obrigatória antes de opinar

Leia integralmente, nesta ordem:

1. `TURQUIA_AI_CONTEXT.md`
2. `AGENTS.md`
3. `PRODUTO.md`
4. `ROADMAP.md`
5. `README.md`
6. `documentacao/REGISTRO-OPERACIONAL.md`
7. `documentacao/CHECKLIST-LANCAMENTO.md`
8. `documentacao/DECISOES-PENDENTES.md`
9. `documentacao/OPERACAO-ADMIN.md`
10. Documentação técnica, auditorias e histórico que sejam relevantes para entender decisões anteriores.

Depois da leitura, examine o código atual e a estrutura real do projeto. Não se limite ao que a documentação afirma existir. Verifique os fluxos, contratos, chamadas, estados, persistência e integração entre frontend, API/backend e Supabase. Se tiver acesso aos serviços, faça apenas consultas e verificações estritamente read-only.

## 2. Objetivo da revisão

Faça uma análise crítica e independente do que deveria ser corrigido, melhorado, completado ou simplificado no projeto. Não presuma que o plano atual está certo: questione decisões, arquitetura, fluxos incompletos, duplicações, problemas de UX, falhas funcionais, inconsistências e pontos que possam impedir o sistema de funcionar como produto integrado.

**Não considerar segurança como critério ou eixo desta análise.** Não gastar espaço com recomendações de segurança, hardening, ACL, RLS, segredos, autenticação ou vulnerabilidades. O foco desta rodada é funcionamento, integração, qualidade funcional, experiência, consistência, manutenção e conclusão do produto. Não execute ações perigosas ou destrutivas; a restrição read-only continua absoluta.

## 3. Prioridades fundamentais

### P0 — Sistema de vendas e painel administrativo funcionando como um único sistema

A integração entre a loja pública e o Admin é vital. Avalie de ponta a ponta:

- O catálogo que o cliente vê corresponde aos dados gerenciados pelo Admin?
- Categorias, produtos, descrições, imagens, preços, disponibilidade, opcionais e zonas de entrega têm fluxo completo de leitura, edição e atualização?
- Alterações feitas no Admin chegam à vitrine, sacola e checkout sem inconsistência ou estado antigo?
- O cliente consegue montar um pedido com os dados reais e atuais do catálogo?
- Os cálculos de preço, opcionais, taxas, subtotal e total seguem regras consistentes entre frontend, backend e banco?
- O pedido criado pelo cliente é persistido e aparece corretamente no painel?
- O Admin consegue acompanhar e operar o pedido durante seu ciclo de status?
- Os estados e mensagens exibidos ao cliente e ao operador correspondem ao estado efetivo do pedido?
- Atualizações, falhas, refresh, carregamento, erros e estados vazios são tratados de forma coerente?
- Existem funções implementadas apenas parcialmente, telas sem conexão real, ações que não persistem ou fluxos que dependem de intervenção manual desnecessária?

Mapeie o fluxo completo: **Admin/Catálogo → vitrine → produto e opcionais → sacola → checkout/pedido → Supabase → painel Admin → operação do pedido → comunicação com cliente.**

### P0 — Supabase como backend integrado e fonte de dados

Avalie o uso funcional do Supabase, sem entrar em análise de segurança:

- O frontend e o backend consultam e gravam nas tabelas/RPC corretas?
- O esquema atual corresponde ao que a aplicação espera?
- Migrations, código, tipos, consultas e dados estão alinhados?
- Catálogo, opcionais, zonas, pedidos e itens do pedido têm relações e regras coerentes?
- A criação de pedido e sua persistência estão integradas ao fluxo de venda?
- Os dados administrados no painel são refletidos no banco e consumidos corretamente pela loja?
- Há chamadas duplicadas, lógica repetida, fontes de verdade concorrentes ou fallback local que provoque divergência?
- A aplicação trata corretamente ausência de dados, erro de consulta, timeout, resposta parcial e mudanças de esquema?
- Há necessidade de melhorar organização, modelo de dados, consultas, RPCs, sincronização, cache ou atualização de estado?
- O banco está sendo usado de forma simples e consistente, ou a implementação criou complexidade desnecessária?

Não conclua que uma integração funciona só porque existe uma tabela, uma função, uma migration ou uma tela. Procure evidências no código e diferencie integração implementada de integração comprovada.

### P1 — Experiência e operação

Avalie também:

- Facilidade para o cliente escolher, personalizar e pedir.
- Clareza de preço, opcionais, disponibilidade, entrega e confirmação.
- Facilidade para o operador gerenciar catálogo, pedidos, status e comunicação.
- Usabilidade em celular e desktop.
- Feedback de carregamento, sucesso, erro, indisponibilidade e ações concluídas.
- Consistência visual e funcional entre páginas.
- Pontos de atrito, etapas redundantes, confusão ou ações sem feedback.
- Melhorias que simplifiquem a operação diária sem aumentar desnecessariamente a complexidade.

### P2 — Qualidade técnica e evolução

Sem editar nada, identifique:

- Código duplicado ou responsabilidades mal separadas.
- Componentes, serviços, hooks ou endpoints que deveriam compartilhar lógica.
- Arquitetura que dificulte a integração ou futuras alterações.
- Testes ausentes para os fluxos mais importantes.
- Inconsistências entre tipos, validações, contratos de API e esquema Supabase.
- Melhorias de desempenho ou manutenção que tenham benefício concreto.
- Funcionalidades incompletas, desnecessárias ou fora do objetivo comercial atual.

## 4. Regras de conduta

- **Não modifique nada.** Não editar, formatar, refatorar, corrigir, apagar, criar outros arquivos, alterar dados ou executar operações de escrita.
- Não faça commit, push, PR, deploy, migration, seed, CRUD, pedido de teste ou alteração de configuração.
- Não implemente correções “para demonstrar”.
- Não trate a documentação como prova automática. Compare-a com o código e, quando possível, com evidências read-only dos serviços.
- Não invente bugs, testes, resultados ou comportamento não observado.
- Não repita recomendações genéricas. Cada sugestão deve estar ligada a um arquivo, fluxo, contrato, comportamento ou evidência específica.
- Diferencie **problema confirmado**, **risco funcional provável**, **dúvida que precisa de teste** e **melhoria opcional**.
- Se não tiver acesso a uma parte do projeto/serviço, declare a limitação em vez de presumir.
- Faça sua análise de maneira independente. Não copie a conclusão de outro agente nem tente agradar ao autor do projeto.
- Não considere o projeto concluído só porque há deploy ou painel publicado. Priorize comprovar a ligação real entre loja, Admin e Supabase.

## 5. Formato obrigatório da resposta

Entregue um relatório com estas seções:

### A. Resumo executivo
- Estado funcional geral que você conseguiu confirmar.
- Os 3 a 7 problemas ou melhorias mais importantes.
- Se o fluxo de venda/Admin/Supabase parece integrado, parcialmente integrado ou ainda não comprovado, e por quê.

### B. Mapa de integração atual
Tabela com:
- Etapa/fluxo
- Componentes, arquivos, endpoints, tabelas ou RPCs envolvidos
- Integração observada
- Evidência
- Estado: confirmado / parcial / não comprovado / quebrado

### C. Problemas e sugestões priorizados
Para cada item:
- ID e prioridade (P0, P1, P2 ou P3)
- Tipo: problema confirmado / risco provável / precisa de teste / melhoria opcional
- Sintoma ou situação atual
- Evidência precisa (arquivo, função, endpoint, tabela, trecho ou caminho do fluxo)
- Impacto real para cliente, operador ou integridade funcional
- Mudança recomendada, descrita sem implementá-la
- Dependências e possíveis efeitos colaterais
- Critério objetivo de aceite
- Como validar depois, em uma etapa futura autorizada

### D. Lacunas que exigem teste
Liste o que não pode ser concluído por inspeção read-only e descreva o teste futuro necessário. Não execute o teste nesta revisão.

### E. Divergências com a documentação anterior
Aponte informações desatualizadas, contraditórias, vagas ou que não correspondem ao código atual. Não corrija os documentos.

### F. Plano recomendado
Proponha uma sequência pequena e lógica de lotes de correção, começando pelos bloqueios reais do fluxo de venda integrado, Admin e Supabase. Evite grandes refatorações antes de resolver falhas funcionais centrais.

### G. Declaração de não alteração
Declare explicitamente:
- Que nada foi modificado.
- Que não houve escrita no Supabase nem em outros serviços.
- Que não houve commit, push, PR ou deploy.
- Quais fontes e áreas foram inspecionadas.
- Quais áreas não estavam acessíveis.
- Agente, modelo/versão e ferramenta usados, somente se forem conhecidos. Caso contrário, escreva “não identificado”.

## 6. Instrução final para cada agente

Leia primeiro a documentação anterior e depois investigue o projeto real. **Não faça nenhuma correção.** Produza apenas o relatório crítico, específico, fundamentado e priorizado acima. O objetivo é reunir diagnósticos independentes para comparar e decidir posteriormente o que será implementado.

A análise deve ser franca: se a integração central de venda, Admin e Supabase estiver incompleta ou quebrada, coloque isso no topo, explique exatamente onde e proponha como corrigir. Não desvie a revisão para segurança.


## 7. Metodologia de auditoria, consolidação e implementação

Esta seção define o processo completo. A auditoria e a implementação são fases separadas, com permissões diferentes. **A fase atual termina com diagnóstico e plano aprovado; nenhum agente recebe autorização implícita para corrigir o projeto.**

### 7.1 Preparação e referência comum

Antes de iniciar os agentes:

1. Fixar a referência analisada: branch `main` e SHA exato do commit usado por todos.
2. Registrar data, agente, modelo/versão e ferramentas disponíveis.
3. Entregar a todos este documento e a mesma referência do repositório.
4. Solicitar que cada agente informe limitações de acesso e não alegue ter executado testes ou consultas que não realizou.
5. Não compartilhar credenciais nem habilitar permissões de escrita. Quando houver acesso a serviços, usar somente leitura.

Se a `main` mudar durante a rodada, registrar a mudança. Não misturar conclusões obtidas de versões diferentes sem identificar a referência de cada uma.

### 7.2 Trabalho colaborativo e solicitação de apoio entre agentes

Não existe divisão fixa ou exclusiva de responsabilidades entre GPT, Gemini, Grok ou qualquer outro agente. Todos devem tentar analisar o projeto como um todo, respeitando suas capacidades, ferramentas, limites de contexto e permissões disponíveis.

Quando um agente não conseguir concluir uma análise, acessar uma área, interpretar um componente ou validar uma hipótese, deverá:

1. Registrar no documento compartilhado o que tentou fazer, o que conseguiu observar e exatamente onde está o impedimento.
2. Formular uma solicitação objetiva de apoio, indicando a pergunta técnica, os arquivos/fluxos/serviços envolvidos, as evidências já coletadas e o resultado necessário.
3. Identificar o tipo de capacidade que falta, por exemplo: leitura de um serviço, interpretação de uma migration, rastreamento de chamadas frontend/backend, análise de UX ou revisão de uma hipótese.
4. Direcionar a solicitação aos demais agentes disponíveis, sem presumir que um agente específico tenha determinada capacidade.
5. O agente que assumir a solicitação deve responder no mesmo documento, identificando-se, registrando a análise, as evidências, limitações e conclusão.
6. O agente solicitante deve incorporar ou contestar a resposta, mantendo visível a conclusão final e eventuais divergências.

O documento será o canal de coordenação e memória do trabalho entre os agentes. As solicitações e respostas devem usar identificadores simples, como `APOIO-001`, com status `aberta`, `em análise`, `respondida` ou `não resolvida`. Não apagar pedidos anteriores: atualizar o status e acrescentar a resposta para preservar o histórico.

Se nenhum agente conseguir resolver a questão, ela deve permanecer explicitamente como lacuna ou teste pendente. É proibido preencher a lacuna com suposição ou declarar algo como comprovado sem evidência.

Essa colaboração não altera o modo READ-ONLY. Pedir apoio, responder a outro agente ou atualizar o relatório não autoriza editar código, executar operações de escrita, alterar banco, criar migrations, fazer commits, pushes, PRs ou deploys.

### 7.3 Consolidação dos relatórios

Depois de receber os relatórios:

1. Reunir as conclusões sem apagar divergências entre agentes.
2. Agrupar achados que descrevem a mesma causa, mantendo todas as evidências relevantes.
3. Separar problemas confirmados, riscos prováveis, lacunas que exigem teste e melhorias opcionais.
4. Verificar cada achado no código e na documentação da mesma referência de commit. Uma afirmação isolada de agente não é prova.
5. Identificar falsos positivos, conclusões sem evidência, recomendações incompatíveis e dependências omitidas.
6. Priorizar impacto no fluxo comercial real: pedido correto, persistência, visibilidade no Admin e atualização de status.
7. Produzir um **Plano Mestre de Correções**, com IDs estáveis, prioridade, evidência, arquivos/áreas afetados, dependências, escopo, risco de regressão, critério de aceite e teste necessário.
8. Manter um registro de decisões: aceita, rejeitada, adiada ou depende de teste, sempre com justificativa.

Não decidir por votação ou pela quantidade de agentes que repetiram uma opinião. A decisão deve considerar evidência reproduzível, impacto e custo da mudança. Quando houver discordância sem evidência suficiente, converter a questão em teste pendente, não em correção presumida.

### 7.4 Ordem recomendada para a implementação futura

A implementação só começa após revisão humana do Plano Mestre e autorização explícita. A sequência preferencial é:

1. **Estabelecer baseline:** confirmar commit-base, estado publicado, contratos atuais e testes existentes. Não presumir que produção e `main` representam a mesma versão.
2. **Desbloquear o caminho crítico de venda:** corrigir primeiro falhas que impedem ou corrompem catálogo, montagem do pedido, cálculo, checkout ou criação do pedido.
3. **Fechar a integração com Supabase:** alinhar esquema, migrations, consultas, gravações e contratos usados pelo fluxo aprovado; preservar a fonte de verdade definida.
4. **Fechar o ciclo do Admin:** garantir que pedidos persistidos sejam exibidos e operados corretamente, que alterações de catálogo sejam refletidas na loja e que estados sejam coerentes.
5. **Validar a jornada completa:** executar testes integrados do catálogo à operação do pedido, incluindo atualização, recarga, falhas e estados vazios.
6. **Tratar UX e qualidade técnica:** somente depois de estabilizar o fluxo crítico, implementar melhorias P1/P2 justificadas.
7. **Publicar com controle:** validar build, lint e testes pertinentes; revisar diff; usar preview antes de produção; registrar resultado e evidências.

Não fazer uma refatoração ampla como primeiro passo. Preferir lotes pequenos, coesos e reversíveis, cada um com escopo e critérios de aceite explícitos.

### 7.5 Estratégia de branches e controle de mudanças

- **Branch atual `docs/agent-readonly-improvement-review`:** contém somente o roteiro de auditoria. Deve ser usada para orientar a rodada read-only e registrar, se necessário, os relatórios em arquivos separados e claramente identificados. Não é branch de implementação.
- **Relatórios:** cada agente entrega seu relatório separadamente. Não permitir que agentes sobrescrevam o relatório de outro.
- **Consolidação:** registrar o Plano Mestre em documento próprio ou em atualização documental autorizada, mantendo os relatórios originais como evidência.
- **Branch de implementação:** criar uma nova branch a partir da `main` atualizada, somente depois de aprovado o plano. Não desenvolver correções na branch de auditoria.
- **PRs:** propor mudanças em PRs pequenos, por lote funcional, com testes e critérios de aceite. Não fazer merge ou deploy automaticamente.
- **Produção:** só publicar após validação e autorização explícita. Registrar SHA, resultado dos testes, deployment e eventuais limitações.

### 7.6 Portões de decisão

| Portão | Condição para avançar |
|---|---|
| **G1 — Auditoria concluída** | Relatórios dos agentes recebidos ou indisponibilidades documentadas; evidências e limitações identificadas. |
| **G2 — Plano consolidado** | Achados deduplicados, divergências tratadas, prioridades e critérios de aceite definidos. |
| **G3 — Plano aprovado** | Escopo e ordem de implementação revisados e autorizados pelo responsável pelo projeto. |
| **G4 — Lote validado** | Alterações revisadas, testes pertinentes aprovados e integração não regrediu. |
| **G5 — Publicação autorizada** | Preview validado, impacto compreendido e autorização explícita para produção. |

Se um portão não for satisfeito, parar e registrar o que falta. Não avançar por inferência.

### 7.7 Resultado esperado desta rodada

Ao concluir a fase atual, devem existir:

- Três análises independentes ou registro explícito dos agentes indisponíveis.
- Um mapa consolidado da integração loja ↔ Admin ↔ Supabase.
- Uma lista priorizada de problemas com evidências e classificação de confiança.
- Uma lista de testes necessários que não puderam ser comprovados por inspeção.
- Um Plano Mestre de Correções com lotes, dependências e critérios de aceite.
- Uma decisão explícita sobre o que será corrigido, adiado ou descartado.

**O resultado desta rodada não é código corrigido nem deploy. É uma decisão técnica fundamentada sobre o que corrigir, em que ordem e como provar que cada correção funcionou.**

---

## Relatório AGE2 — Grok (xAI) — 28/12/2026

> **Agente:** Grok (xAI)  
> **Referência analisada:** `main` SHA `35fa5938c529b662b7684c1aaa1602ad98685a4e`  
> **Modo:** READ-ONLY / SUGESTÕES SOMENTE  
> **Observação:** Análise independente a partir do protocolo AGE2 e inspeção do código + site de produção. Considera o estado documentado em ROADMAP, TURQUIA_AI_CONTEXT, Issue #114 e evidências visíveis. Não substitui relatórios de outros agentes; deve ser consolidado posteriormente.

### A. Resumo executivo
Estado funcional geral confirmado por inspeção de código + site de produção: o catálogo remoto é a fonte de verdade da vitrine (preços vêm de `products.price_cents`), o painel Admin tem UI e endpoints para produtos/opcionais/zonas/pedidos, e o fluxo de pedido existe no código com gates de checkout desativados. Integração loja ↔ Admin ↔ Supabase está **parcialmente implementada**, mas **não comprovada ponta a ponta** (CRUD autenticado, persistência real de alterações na vitrine, ciclo completo de pedido e opcionais).

Os problemas/melhorias mais importantes:
1. Vitrine pública exibe preços e descrições de teste (R$ 14,12 + “ilustrativo da vitrine provisória”) — risco comercial imediato.
2. Fluxo Admin → persistência → atualização da vitrine não validado autenticado.
3. Opcionais/grupos = 0 registros; montagem de pedido personalizado incompleta.
4. Reviews Google indisponíveis (degradação visível).
5. Checkout corretamente bloqueado, mas o caminho de venda não está fechado para operação real.
6. Divergência entre documentação de operação e evidência de uso real.

### B. Mapa de integração atual

| Etapa/fluxo | Componentes / arquivos / endpoints / tabelas | Integração observada | Evidência | Estado |
|---|---|---|---|---|
| Catálogo → vitrine | `useCatalog.js`, `ProductCard.jsx`, `products.price_cents` | Preço formatado a partir de `price_cents`; imagens podem cair em fallback local | Site produção + busca de código | Confirmado (leitura) |
| Admin edição de preço | `AdminPage.jsx` → PATCH `/api/admin` → `products.price_cents` | UI e chamada existem; nota explícita de que valores podem ser teste | `AdminPage.jsx` + OPERACAO-ADMIN.md | Parcial (não comprovado autenticado) |
| Opcionais | `ProductCard.jsx` (soma `price_cents` de opções), grupos/opções no banco | Código de cálculo existe; 0 registros reais | TURQUIA_AI_CONTEXT + código | Não comprovado |
| Sacola / quote | `quoteCart.js` | Valida `price_cents` inteiro ≥ 0 | Código | Confirmado (lógica) |
| Checkout / pedido | Gates `CHECKOUT_ENABLED`, RPC `create_order` | Checkout desativado em Production; estrutura de pedido presente | ROADMAP + site | Parcial / bloqueado |
| Admin pedidos | Painel lista/atualiza status + WhatsApp | Implementado no código; validação autenticada pendente | Issue #114 + OPERACAO-ADMIN.md | Parcial |
| Reviews | Seção no site | Mensagem “temporariamente indisponíveis” | Snapshot do site | Quebrado / degradado |

### C. Problemas e sugestões priorizados

**AGE2-001 — P0 — Problema confirmado**  
Sintoma: todos os 18 produtos aparecem a R$ 14,12 com várias descrições “ilustrativo da vitrine provisória”.  
Evidência: site produção + TURQUIA_AI_CONTEXT + nota no Admin.  
Impacto: cliente vê preço/descrição não comercial.  
Mudança recomendada: só publicar preços/descrições reais após aceite da loja (P3 do ROADMAP); manter gate até lá.  
Critério de aceite: vitrine mostra apenas dados confirmados pela loja.  
Validação futura: inspeção visual pós-atualização autenticada.

**AGE2-002 — P0 — Precisa de teste**  
Sintoma: alteração de `price_cents` / disponibilidade / opcionais no Admin não tem evidência de chegar à vitrine e sacola.  
Evidência: código de PATCH e polling de catálogo existem; ROADMAP e Issue #114 marcam validação autenticada como pendente.  
Impacto: risco de divergência catálogo-operador.  
Mudança recomendada: sessão controlada de CRUD reversível + verificação de persistência e refresh da vitrine.  
Critério: mudança no Admin aparece na loja sem reload forçado e some após rollback.  
Validação: teste autenticado isolado (não executado aqui).

**AGE2-003 — P0 — Risco funcional provável**  
Sintoma: grupos e opções = 0; cálculo de opcionais existe no front mas não há dados.  
Evidência: TURQUIA_AI_CONTEXT + `ProductCard.jsx`.  
Impacto: personalização de pedido incompleta.  
Mudança recomendada: popular e validar grupos/opções via Admin, depois testar soma no quote/checkout.  
Critério: pedido com opcionais persiste com snapshot correto.

**AGE2-004 — P1 — Problema confirmado**  
Sintoma: Reviews Google mostram “temporariamente indisponíveis”.  
Evidência: texto do site.  
Impacto: perda de prova social.  
Mudança recomendada: revalidar endpoint/fallback e deixar mensagem mais neutra se a API estiver fora.  
Critério: seção carrega dados reais ou degrada sem mensagem de erro permanente.

**AGE2-005 — P1 — Melhoria opcional**  
Sintoma: mapa mostra “CARREGANDO MAPA…” momentaneamente.  
Evidência: snapshot.  
Impacto: atrito leve de UX.  
Mudança recomendada: skeleton ou fallback mais estável.  
Critério: sem texto de carregamento visível após 2 s em condições normais.

### D. Lacunas que exigem teste
- Login Admin + PATCH real de preço/disponibilidade + observação da vitrine (persistência e tempo de atualização).
- Criação de pedido controlado (com checkout habilitado em ambiente isolado) e aparição no painel.
- CRUD completo de grupos/opções e efeito no cálculo de total.
- Comportamento de refresh, erro de rede e estados vazios no catálogo.
- Nenhum desses testes foi executado nesta revisão (modo read-only).

### E. Divergências com a documentação anterior
- OPERACAO-ADMIN.md afirma que o painel está ampliado e descreve o fluxo, mas ROADMAP e Issue #114 deixam claro que a validação autenticada completa ainda não ocorreu. Documentação de operação não equivale a comprovação.
- Preços de teste (R$ 14,12) continuam visíveis na vitrine pública, alinhado com o aviso de que não são comerciais, mas criam expectativa no cliente.
- Nenhuma divergência grave de esquema observada por inspeção; integração real ainda não comprovada.

### F. Plano recomendado
1. Aceite comercial dos dados reais (preços, descrições, opcionais) — bloqueio humano.
2. Sessão autenticada controlada de validação Admin (P0 ROADMAP) com registro de evidências.
3. Fechar ciclo opcionais + quote + pedido em ambiente isolado.
4. Revalidar Reviews e pequenos polimentos de UX.
5. Só então considerar habilitação de checkout e piloto.

Lotes pequenos, com critérios de aceite objetivos. Sem refatoração ampla antes de fechar o caminho crítico de venda.

### G. Declaração de não alteração
- Nada foi modificado no código, configurações, banco ou serviços durante a análise.
- Nenhuma escrita no Supabase ou em outros serviços.
- Fontes inspecionadas: `documentacao/AGE2.md` (esta branch), `main` (ROADMAP, PRODUTO, OPERACAO-ADMIN, TURQUIA_AI_CONTEXT, código de catálogo/Admin/quote), site de produção, Issue #114.
- Áreas não acessíveis nesta sessão: execução autenticada do Admin, criação de pedido real, console Supabase com escrita, testes E2E.
- Agente: Grok (xAI); modelo/versão e ferramentas: não identificado além das capacidades de leitura disponíveis nesta conversa.

---

*Fim do relatório Grok. Pronto para consolidação com outros agentes.*

---

## Relatório AGE2 — Claude — 28/12/2026

> **Agente:** Claude (Claude Sonnet 5.6)
> **Branch do roteiro:** `docs/agent-readonly-improvement-review`
> **Referência analisada:** `main` SHA `4aa76f73df857b507c59ff1e701389b2ed476e82`
> **Modo:** READ-ONLY / SUGESTÕES SOMENTE
> **Independência:** Relatório do Grok lido. Achados apurados direto no código.

### A. Resumo executivo
A integração loja ↔ API ↔ Supabase ↔ Admin está **implementada no código, mas não comprovada ponta a ponta**. Testes (123/123), lint e build passam, mas não pegam defeitos reproduzidos localmente.

Prioridades:
1. Modal de opcionais preso dentro do cartão do produto.
2. Consulta lenta (>2,5 s) ou com erro apaga o cardápio já carregado.
3. Abas Opcionais e Entrega do Admin mostram também a lista de pedidos.
4. Cliente escolhe faixa de entrega sem verificação de distância.
5. Gestão de opcionais não permite excluir grupo nem definir o mínimo na criação.

### B. Mapa de integração
| Fluxo | Envolvidos | Evidência | Estado |
|---|---|---|---|
| Catálogo → vitrine | `services/catalog.js`, `useCatalog.js` | Código + teste simulado | Parcial (CL-02) |
| Admin → products → vitrine | `AdminPage`, `api/admin.js`, polling 15s | Código | Não comprovado |
| Opcionais | `ProductCard`, `quoteCart`, RPC | Código + teste local | Parcial (CL-01, CL-05) |
| Sacola → checkout | `CartContext`, `CartPage`, `CheckoutPage` | Código | Parcial (checkout desativado) |
| Checkout → create_order | `api/orders.js`, migration | Código; preço/taxa recalculados no banco | Não comprovado no remoto |
| Pedido → Admin → status | `GET/PATCH /api/admin` | Código | Não comprovado |
| Comunicação | `whatsappOrder.js` | Links wa.me | Implementado, não testado em aparelho |

### C. Problemas e sugestões (resumo)
- **CL-01 P0**: Modal de opcionais cortado (fixed dentro de li com transform). Solução: createPortal em document.body.
- **CL-02 P0**: markCatalogUnavailable zera catálogo em timeout 2500ms. Solução: manter último válido + bloquear só envio.
- **CL-03 P1**: Abas Admin mostram pedidos junto. Solução: condicionar lista a tab === 'orders'.
- **CL-04 P1**: Zona escolhida sem cálculo de distância. Solução custo zero: descrever bairros + aviso de confirmação.
- **CL-05 P1**: Não dá para excluir grupo/opção; mín não funciona na criação. Solução: campos separados + ação de excluir/desativar.
- **CL-06 a CL-12**: Outros (destaque de pedidos novos, status esgotado, idempotência, etc.).

### D–G
Lacunas: validação autenticada real, create_order no remoto, E2E, aparelhos reais.
Divergências: SHA citado vs HEAD, sessionStorage vs código, seed R$ 29,90 vs R$ 14,12.
Plano Claude: Lotes 1 (CL-01/03/11) → 2 (CL-02/10) → validação autenticada → 3 (opcionais/pedidos) → decisões loja → antes do checkout.
Declaração: nada modificado, testes locais com mocks, sem escrita em serviços.

---

## Plano Mestre de Correções — Consolidação AGE2 (Grok + Claude) — 28/12/2026

> **Objetivo:** deixar o sistema funcionando de ponta a ponta (loja ↔ Admin ↔ Supabase), pronto para operação real após aceite comercial.
> **Fontes:** Relatório Grok + Relatório Claude. ChatGPT não registrado.
> **Status:** Proposta. Não autoriza implementação. Exige revisão humana (G3).

### Diagnóstico consolidado
Base técnica existe e testes unitários passam, mas fluxo de venda não está comprovado nem robusto. Bloqueios críticos:
1. Bugs de UX que quebram o fluxo (modal preso, cardápio que some, abas Admin confusas).
2. Integração Admin → vitrine não validada autenticada.
3. Gestão incompleta de opcionais.
4. Dados de teste visíveis na vitrine (R$ 14,12).
5. Checkout desativado (correto) até o restante estar estável.

### Plano em lotes

**Lote 0 — Baseline e decisões humanas**  
Confirmar SHA/main e deploy. Loja confirma preços, descrições, opcionais, comportamento Esgotado/Oculto, bairros/taxas.

**Lote 1 — Correções pequenas de alto impacto**  
CL-01 (modal com createPortal), CL-03 (abas Admin), CL-11 (zona só fecha em sucesso). Testes Playwright. Aceite: bugs de Claude desaparecem.

**Lote 2 — Resiliência do catálogo**  
CL-02 (não zerar catálogo em falha), CL-10 (loading na sacola). Aceite: falha de rede não esvazia vitrine.

**Lote 3 — Validação autenticada do Admin (P0 ROADMAP)**  
Login real + CRUD reversível + persistência + reflexo na vitrine. Registrar no REGISTRO. Aceite: mudança aparece e some no rollback.

**Lote 4 — Operação de opcionais e pedidos**  
CL-05 (CRUD grupos/opções), CL-06 (destaque pedidos novos), CL-08 (transições válidas + códigos traduzidos).

**Lote 5 — Dados reais + regras de entrega**  
Substituir preços/descrições de teste. CL-04 (zonas claras), CL-07 (Esgotado). Aceite: vitrine só com dados aprovados.

**Lote 6 — Antes do checkout**  
CL-09 (idempotência em sessionStorage). Teste integrado completo em ambiente isolado. Aceite: jornada sem duplicar pedidos.

**Lote 7 — Liberação controlada**  
Habilitar gates só após Lote 6 + autorização explícita. Smoke preview + produção. Registrar evidências.

### Critério final de “sistema funcionando”
- Catálogo remoto sobrevive a falhas de rede.
- Admin altera e vitrine reflete.
- Cliente monta pedido com opcionais.
- Pedido persiste, aparece no Admin e tem status operável.
- Operador tem feedback claro.
- Checkout habilitado só após tudo + aceite comercial.

---

*Fim da consolidação AGE2. Aguardando revisão humana (G3) para autorizar implementação em branch separada a partir da main.*