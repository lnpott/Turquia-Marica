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
