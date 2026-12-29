# Operação do catálogo e pedidos

Documento de processo (Fase 7). Não substitui o aceite presencial da loja.

## Escopo atual

O painel `/admin` está ampliado no código/produção para gestão de produtos, grupos e opcionais, zonas de entrega e pedidos, com validações de transição e ações de WhatsApp. A validação autenticada completa de CRUD e persistência continua pendente; consulte `ROADMAP.md`. Este documento descreve operação segura, não comprova que cada fluxo foi testado.

## Responsabilidades

| Papel | O que faz |
|---|---|
| Dono/operador da loja | Confirma pedido no WhatsApp, prepara, entrega, recebe pagamento |
| Responsável técnico | Aplica migrations, guarda `SUPABASE_SERVICE_ROLE_KEY` e `ADMIN_TOKEN` só no servidor |
| Painel `/admin` | Lista pedidos e produtos; altera `price_cents` e status com Bearer = `ADMIN_TOKEN` |

## Acesso

1. Definir `ADMIN_TOKEN` nas variáveis de ambiente da Vercel (Production, Preview, Development). **Nunca** prefixar com `VITE_`.
2. Em produção o valor deve ser longo e aleatório. Não reutilizar a service role nem a anon key.
3. Abrir `/admin` (URL não está no menu público).
4. Informar o mesmo valor de `ADMIN_TOKEN`. O front envia `Authorization: Bearer …`; a API compara com `process.env.ADMIN_TOKEN` (comparação em tempo constante). Token errado → 401.
5. A **service role** só é usada no servidor depois dessa validação. O Bearer do cliente **nunca** é a chave Supabase.
6. Alternativa segura: Supabase Dashboard com usuário restrito, sem service role no laptop do balcão.

### Estado em 28/11/2026

- `/admin` sobe e autentica em produção.
- Front sanitiza o token (remove BOM `U+FEFF` e espaços) antes do header; armazenamento temporário na sessão do navegador (`sessionStorage`).
- API sanitiza `ADMIN_TOKEN`, `VITE_SUPABASE_URL` / `SUPABASE_URL` e `SUPABASE_SERVICE_ROLE_KEY` antes de usar (evita `TypeError: ByteString` / 65279).
- Parse do Bearer corrigido (`\s` real, não literal `\\s`).
- Usar `ADMIN_TOKEN` forte (≥32 caracteres aleatórios), nunca senha simples ou reutilizada.

## Fluxo de pedido

1. Cliente grava pedido → status inicial `pending`.
2. Cliente pode abrir o WhatsApp com resumo; isso **não** muda o status.
3. Operador confirma pelo WhatsApp e, se usar o painel, atualiza o status (`confirmed`, `preparing`, `dispatched`, `delivered`, `cancelled`).
4. Pagamento é na entrega (cartão, dinheiro ou Pix no ato). O sistema não registra pagamento online.

## Catálogo

- Preços oficiais vivem em `products.price_cents` no Supabase.
- O seed inicial de R$ 29,90 **não** é cardápio comercial até a loja publicar valores reais.
- O painel `/admin` é o único fluxo de edição de preço; a gravação usa PATCH autenticado e persiste em `products.price_cents` no Supabase.
- `src/data/menu.js` fornece somente imagens de apoio, nunca produtos ou preços de contingência.
- A vitrine atualiza o catálogo a cada 15 segundos com a aba visível, ao recuperar foco/visibilidade e após alteração no painel.

## Contingência

- Se o catálogo Supabase falhar ou expirar, a vitrine não exibe produtos nem preços locais; a sacola e o checkout permanecem bloqueados até a leitura remota voltar.
- Se `create_order` não estiver aplicada no projeto remoto, `POST /api/orders` falha e nenhum pedido é gravado.
- Se o WhatsApp não abrir, o pedido permanece no banco e deve ser consultado no painel/Dashboard.
- Se `/api/admin` retornar `FETCH_FAILED` com mensagem de tabela/relação, conferir migrations no projeto Supabase ligado à produção.
- Se aparecer erro de ByteString / caractere 65279: alguma env var na Vercel foi colada com BOM. O código já limpa; ainda assim vale regravar a variável sem BOM e redeployar.
