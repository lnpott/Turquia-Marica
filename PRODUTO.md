# PRODUTO — Turquia Lanches Digital

> Documento estável de propósito, escopo e princípios. O estado de implementação e as pendências ficam no `ROADMAP.md`.
> Revisado em 28/12/2026.

## O que é

Plataforma digital própria da Turquia Lanches, em Parque Nanci, Maricá/RJ: site institucional, catálogo remoto, sacola, estrutura de pedidos e painel administrativo, com Supabase como backend de dados e WhatsApp como canal complementar.

Produção: https://turquia-marica.vercel.app/

## Escopo funcional do produto

- Site institucional e apresentação da loja.
- Catálogo remoto de categorias e produtos.
- Sacola e fluxo de checkout controlado por gates de segurança.
- Persistência de pedidos por backend/RPC transacional.
- Painel `/admin` protegido, com gestão de produtos, grupos/opções, zonas de entrega e pedidos, conforme implementação atual.
- Comunicação complementar via WhatsApp.
- Operação administrativa e validações para evitar preço, status ou dados inválidos.

A implementação efetiva é determinada pelo código e deve ser revalidada; este documento não afirma que todo fluxo está aprovado para produção comercial.

## Princípios invioláveis

1. Supabase é fonte de verdade para catálogo, preços, zonas e pedidos.
2. Preço oficial reside em `public.products.price_cents`; cliente não é autoridade para preço, taxa ou total.
3. Alterações de preço são realizadas pelo painel autenticado, via backend autorizado.
4. Pedido finalizado deve ser persistido de forma transacional; WhatsApp não substitui o registro.
5. Checkout Production permanece desativado até validação ponta a ponta, dados comerciais reais e aceite explícito da loja.
6. Snapshots históricos de pedidos não devem ser alterados por atualizações de catálogo.
7. Segredos, incluindo `ADMIN_TOKEN` e `SUPABASE_SERVICE_ROLE_KEY`, permanecem server-side e nunca são documentados em valor.
8. Não inventar produtos, preços, opcionais, taxas, horários, pagamentos ou informações comerciais.
9. Preços de teste, atualmente documentados como R$ 14,12, não podem ser apresentados como preço oficial.
10. Custo adicional objetivo: R$ 0. Nenhum upgrade, contratação ou recurso pago sem autorização explícita.
11. Toda mudança relevante deve ter plano prévio, agente executor identificado, resultado real e evidência no registro operacional.
12. Deployment READY, smoke isolado ou CI verde não equivalem a aceite comercial nem prova de todos os fluxos integrados.

## Fora do escopo atual

- Login de cliente.
- Gateway de pagamento online.
- Aplicativo nativo.
- Marketplace ou integração completa com plataformas de delivery.
- Gestão avançada de estoque.
- Automação completa de WhatsApp Business.

## Fontes

- Implementação e configuração real: código e serviços.
- Objetivo e princípios: este documento.
- Status, plano e critérios: `ROADMAP.md`.
- Decisões comerciais: `documentacao/DECISOES-PENDENTES.md`.
- Gate de lançamento: `documentacao/CHECKLIST-LANCAMENTO.md`.
- Execução e evidências: `documentacao/REGISTRO-OPERACIONAL.md`.
- Regras para agentes: `AGENTS.md`.
