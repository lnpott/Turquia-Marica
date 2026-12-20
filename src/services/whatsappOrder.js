import { formatCents } from '../lib/money'

const DEFAULT_WHATSAPP_PHONE = '5521964699374'

function getStoreWhatsAppPhone() {
  const envPhone = typeof import.meta !== 'undefined' ? import.meta.env?.VITE_WHATSAPP_PHONE : ''
  const digits = String(envPhone || '').replace(/\D/g, '')
  return digits.length >= 10 ? digits : DEFAULT_WHATSAPP_PHONE
}

const PAYMENT_LABELS = {
  card_delivery: 'Cartão (maquininha na entrega)',
  cash_delivery: 'Dinheiro na entrega',
  pix_delivery: 'Pix no ato da entrega',
}

/**
 * Monta o link wa.me a partir do pedido já persistido.
 * Retorna null se faltar referência ou total do servidor.
 * Não marca enviado, aceito ou pago.
 */
export function buildOrderWhatsAppUrl({
  orderNumber,
  customerName,
  deliveryAddress,
  deliveryReference,
  items,
  paymentMethod,
  paymentChangeFor,
  subtotalCents,
  deliveryFeeCents,
  totalCents,
  notes,
}) {
  if (orderNumber == null || orderNumber === '') return null
  if (!Number.isFinite(Number(totalCents))) return null
  if (!Number.isFinite(Number(subtotalCents))) return null
  if (!Number.isFinite(Number(deliveryFeeCents))) return null

  let paymentLabel = PAYMENT_LABELS[paymentMethod] || String(paymentMethod || 'não informado')
  if (paymentMethod === 'cash_delivery' && paymentChangeFor) {
    paymentLabel = `Dinheiro na entrega (troco para ${paymentChangeFor})`
  }

  const itemsListText = (items || [])
    .map((item) => {
      const name = item.name || item.product_name || item.item_name_snapshot || 'Item'
      const productLine = `• ${item.quantity}x ${name}`
      const snapshots = item.optionSnapshots ?? item.option_snapshots ?? item.order_item_options ?? []
      const optionLines = Array.isArray(snapshots) ? snapshots.map((option) => {
        const optionName = option.optionName || option.option_name || option.name || 'Opcional'
        const quantity = option.quantity ?? item.quantity ?? 1
        const total = option.totalPriceCents ?? option.total_price_cents
        const price = Number.isFinite(Number(total)) ? ` (${formatCents(Number(total))})` : ''
        return `  + ${quantity}x ${optionName}${price}`
      }) : []
      return [productLine, ...optionLines].join('\n')
    })
    .join('\n')

  const message = [
    `*NOVO PEDIDO #${orderNumber} — TURQUIA LANCHES*`,
    `--------------------------------`,
    `*Cliente:* ${customerName || '—'}`,
    `*Endereço:* ${deliveryAddress || '—'}`,
    `*Ponto de Ref.:* ${deliveryReference || '—'}`,
    notes ? `*Observações:* ${notes}` : null,
    `--------------------------------`,
    `*Itens:*`,
    itemsListText || '• (sem itens na resposta)',
    `--------------------------------`,
    `*Subtotal:* ${formatCents(subtotalCents)}`,
    `*Taxa de Entrega:* ${formatCents(deliveryFeeCents)}`,
    `*Total:* ${formatCents(totalCents)}`,
    `*Pagamento:* ${paymentLabel}`,
    `--------------------------------`,
    `_Pedido registrado no sistema. Aguardo confirmação e estimativa de entrega._`,
  ]
    .filter((line) => line != null && line !== '')
    .join('\n')

  return `https://wa.me/${getStoreWhatsAppPhone()}?text=${encodeURIComponent(message)}`
}

const STATUS_TEMPLATES = {
  confirmed: (order) =>
    `Olá, ${order.customer_name || 'cliente'}! Seu pedido *#${order.order_number}* na *Turquia Lanches* foi *CONFIRMADO* (Total: ${formatCents(order.total_cents)}). Já estamos organizando o preparo!`,
  preparing: (order) =>
    `Olá, ${order.customer_name || 'cliente'}! Seu pedido *#${order.order_number}* na *Turquia Lanches* entrou *EM PREPARO*.`,
  dispatched: (order) =>
    `Olá, ${order.customer_name || 'cliente'}! Seu pedido *#${order.order_number}* *SAIU PARA ENTREGA* no endereço ${order.delivery_address || 'informado'}.`,
  delivered: (order) =>
    `Olá, ${order.customer_name || 'cliente'}! Seu pedido *#${order.order_number}* foi marcado como *ENTREGUE*. Obrigado pela preferência!`,
  cancelled: (order) =>
    `Olá, ${order.customer_name || 'cliente'}. Seu pedido *#${order.order_number}* na *Turquia Lanches* foi *CANCELADO*. Qualquer dúvida, fale conosco por aqui.`,
}

/**
 * Monta link wa.me para notificação manual ao cliente conforme o status do pedido.
 * Não realiza envio automático via API.
 */
export function buildCustomerStatusWhatsAppUrl(order, status) {
  if (!order?.order_number || !order?.customer_phone) return null
  const digits = String(order.customer_phone).replace(/\D/g, '')
  if (digits.length < 10) return null
  const phone = digits.startsWith('55') ? digits : `55${digits}`
  const template = STATUS_TEMPLATES[status || order.status]
  if (!template) return null
  return `https://wa.me/${phone}?text=${encodeURIComponent(template(order))}`
}
