# Revisão independente do projeto por agentes de IA — somente diagnóstico

> **Objetivo:** convocar agentes/modelos diferentes para ler a documentação anterior, inspecionar o projeto real e propor melhorias de forma independente, sem alterar absolutamente nada.
>
> **Modo obrigatório: READ-ONLY / SUGESTÕES SOMENTE.**
> Nenhum arquivo, código, documentação existente, configuração, banco de dados, migration, serviço, branch ou deployment pode ser alterado durante esta revisão. Não criar commits, PRs ou deploys. A única alteração autorizada nesta etapa foi adicionar este roteiro de revisão.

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
