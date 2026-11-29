# ROADMAP — plataforma digital Turquia Lanches

> Este documento descreve o produto-alvo e a sequência de implantação.
> O estado implementado está em `GUIA.md` e o operacional em `documentacao/PROXIMOS-PASSOS.md`.
> Última atualização de status: **29/11/2026** (main @ `2e60bef`).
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
| Autoridade de preço | Servidor/banco, nunca o navegador |
| Atomicidade | Pedido, itens e opcionais em uma transação |
| WhatsApp | Canal complementar após persistência, nunca armazenamento principal |
| Backend | Funções server-side da Vercel |
| Segredos | Somente variáveis server-side protegidas na Vercel |
| Autenticação do cliente | Fora do MVP |
| Administração inicial | `/admin` + `ADMIN_TOKEN` (painel próprio já existe) |
| Pagamento online | Fora do MVP até contratação e integração de gateway |
| Marketplace | Não reintroduzir iFood ou outro marketplace sem decisão explícita |

## 3. Estado em `main` (29/11/2026 — `2e60bef`)

Inventário vivo em `GUIA.md` e sequência operacional em `documentacao/PROXIMOS-PASSOS.md`.

**Resumo do que avançou em 29/11:**

- Auditoria identificou falha de sanitização de env em `api/orders.js` (BOM/caracteres invisíveis).
- Correção aplicada (PR #63): `cleanEnv` compartilhado + classificação de erros de conexão.
- `POST /api/orders` **grava pedidos de verdade** em produção (há pedido real no banco).
- `ADMIN_TOKEN` operacional (valor temporário simples `turquia2026`).
- Painel `/admin` lista pedidos e produtos.

**Ainda aberto (comercial / operação):**

- Preços oficiais da loja (maioria ainda no seed R$ 29,90; `tabua` em R$ 22,11).
- Fotos oficiais, opcionais, treino do operador.
- Token admin forte definitivo.
- Checklist de lançamento assinado.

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
| D8 | Responsável e processo de atualização do catálogo | 1 e 7 | Definir quem publica preços e disponibilidade |
| D9 | Dados obrigatórios do cliente e política de privacidade/retenção | 4–5 | Minimização de dados e finalidade explícita |
| D10 | Projeto Supabase, ambientes e responsáveis pelo acesso | 0–1 | Separar desenvolvimento e produção; nunca compartilhar service role |

A lista detalhada está em `documentacao/DECISOES-PENDENTES.md`.

## 5. Fases de implantação

| Fase | Entrega | Dependências / bloqueios | Status (29/11/2026) |
|---|---|---|---|
| 0 | Alinhamento documental, inventário técnico, confirmação de ambiente e decisões | — | **Concluída** |
| 1 | Projeto Supabase, schema inicial, RLS, migrations e configuração segura dos ambientes | D10 | **Concluída** na fundação |
| 2 | Catálogo real vindo do Supabase | D1, D2, D8 | **Parcial.** Lê Supabase; preços oficiais da loja ainda pendentes |
| 3 | Sacola, quantidades, opcionais e resumo calculado | Fase 2; D2 | **Aceite técnico no código** |
| 4 | Dados do cliente, entrega, validação de área, taxa, total | D3, D4, D7, D9 | **Parcial.** Só entrega; zona do banco |
| 5 | Endpoint server-side de finalização e gravação transacional | Fases 1–4 | **Concluída tecnicamente.** RPC funcional e pedidos sendo gravados |
| 6 | Confirmação + WhatsApp opcional pós-persistência | Fase 5; D5 | **Aceite técnico no código** |
| 7 | Operação do catálogo e acompanhamento de pedidos (`/admin`) | D8 | **Parcial.** Painel funcional; treino e preços oficiais pendentes |
| 8 | QA, segurança, lançamento gradual | Fases anteriores | **Checklist criado; não assinado** |

## 6–9. (Modelo de dados, segurança, estados, critérios de qualidade)

Mantidos conforme versão anterior. Ver histórico do arquivo se precisar do texto completo dessas seções.

## 10. Próximos passos após a Fase 8 (atualizado 29/11/2026)

A sequência de fases 0–8 do MVP técnico está **implementada**. O que resta é **operacionalização e dados comerciais**.

### Imediato (já desbloqueado tecnicamente)

1. ~~Aplicar RPC `create_order`~~ → **feito e validado** (pedidos gravando).
2. ~~Desbloquear `/admin`~~ → **feito** (token temporário `turquia2026`).
3. Validar idempotência com retry explícito da mesma `idempotency_key`.
4. Trocar `ADMIN_TOKEN` por valor forte quando for para uso real da loja.

### Comercial (D1 — preços oficiais) — plano prioritário

Ver detalhamento completo em `documentacao/PROXIMOS-PASSOS.md` seção **B**.

Resumo:

1. Coletar da loja a lista oficial de preços (em reais).
2. Aplicar via `/admin` (PATCH `price_cents`) ou Table Editor do Supabase.
3. Confirmar impacto em: cardápio do site → sacola (`quoteCart`) → checkout → snapshot no pedido.
4. Corrigir o valor divergente da `tabua` (hoje R$ 22,11).
5. Só então considerar o catálogo “oficial” para lançamento.

### Lançamento e pós-MVP

- Assinar `documentacao/CHECKLIST-LANCAMENTO.md`.
- Treinar operador no fluxo (pedido no painel + WhatsApp).
- Monitoramento mínimo de falhas de `POST /api/orders`.
- Evoluções futuras: opcionais reais, fotos oficiais, token forte, etc.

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
