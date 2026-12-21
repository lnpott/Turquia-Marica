const PAYMENTS = new Set(['card_delivery', 'cash_delivery', 'pix_delivery'])
const MAX_ITEMS = 30
const MAX_OPTION_IDS_PER_ITEM = 30

/**
 * Valida e normaliza o body de POST /api/orders antes da RPC.
 * Não confia em preço enviado pelo cliente.
 */
export function validateOrderPayload(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, code: 'INVALID_JSON' }
  }

  const idempotencyKey = typeof body.idempotencyKey === 'string' ? body.idempotencyKey.trim() : ''
  if (!idempotencyKey || idempotencyKey.length < 8 || idempotencyKey.length > 80) {
    return { ok: false, code: 'INVALID_IDEMPOTENCY_KEY' }
  }

  const customerName = typeof body.customerName === 'string' ? body.customerName.trim() : ''
  const customerPhone = typeof body.customerPhone === 'string' ? body.customerPhone.trim() : ''
  const deliveryAddress = typeof body.deliveryAddress === 'string' ? body.deliveryAddress.trim() : ''
  const deliveryReference = typeof body.deliveryReference === 'string' ? body.deliveryReference.trim() : ''

  if (
    customerName.length < 2 || customerName.length > 120 ||
    customerPhone.length < 8 || customerPhone.length > 20 ||
    deliveryAddress.length < 5 || deliveryAddress.length > 240 ||
    deliveryReference.length < 2 || deliveryReference.length > 160
  ) {
    return { ok: false, code: 'MISSING_CUSTOMER_FIELDS' }
  }

  if (!PAYMENTS.has(body.paymentMethod)) {
    return { ok: false, code: 'INVALID_PAYMENT_METHOD' }
  }

  const zoneId = typeof body.zoneId === 'string' ? body.zoneId.trim() : ''
  const customerCepDigits = typeof body.customerCep === 'string'
    ? body.customerCep.replace(/\D/g, '')
    : ''
  const customerCep = customerCepDigits.length === 8 ? customerCepDigits : null
  // zoneId continua aceito para compatibilidade quando não há faixas de CEP no banco.
  // Se houver faixas, a RPC resolve a zona pelo CEP e exige customerCep válido.
  if ((!zoneId || zoneId.length > 80) && !customerCep) {
    return { ok: false, code: 'DELIVERY_ZONE_UNAVAILABLE' }
  }
  if (body.customerCep != null && body.customerCep !== '' && !customerCep) {
    return { ok: false, code: 'INVALID_CEP' }
  }

  if (!Array.isArray(body.items) || body.items.length < 1 || body.items.length > MAX_ITEMS) {
    return { ok: false, code: 'EMPTY_CART' }
  }

  const items = []
  for (const item of body.items) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) {
      return { ok: false, code: 'PRODUCT_UNAVAILABLE' }
    }

    const productId = typeof item.productId === 'string' ? item.productId.trim() : ''
    if (!productId || productId.length > 80) return { ok: false, code: 'PRODUCT_UNAVAILABLE' }

    const quantity = item.quantity
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20) {
      return { ok: false, code: 'INVALID_QUANTITY' }
    }

    if (item.optionIds != null && !Array.isArray(item.optionIds)) {
      return { ok: false, code: 'INVALID_OPTIONS' }
    }

    const optionIds = item.optionIds ?? []
    if (optionIds.length > MAX_OPTION_IDS_PER_ITEM) {
      return { ok: false, code: 'INVALID_OPTIONS' }
    }
    if (optionIds.some((id) => typeof id !== 'string' || !id.trim() || id.length > 80)) {
      return { ok: false, code: 'INVALID_OPTIONS' }
    }
    const normalizedOptionIds = optionIds.map((id) => id.trim())
    if (new Set(normalizedOptionIds).size !== normalizedOptionIds.length) {
      return { ok: false, code: 'DUPLICATE_OPTIONS' }
    }

    items.push({ productId, quantity, optionIds: normalizedOptionIds })
  }

  if (
    (body.paymentChangeFor != null && typeof body.paymentChangeFor !== 'string') ||
    (body.notes != null && typeof body.notes !== 'string')
  ) {
    return { ok: false, code: 'INVALID_ORDER_PAYLOAD' }
  }

  const paymentChangeFor = body.paymentMethod === 'cash_delivery'
    ? (body.paymentChangeFor ?? '').trim()
    : ''
  const notes = (body.notes ?? '').trim()
  if (paymentChangeFor.length > 40 || notes.length > 400) {
    return { ok: false, code: 'INVALID_ORDER_PAYLOAD' }
  }

  return {
    ok: true,
    payload: {
      idempotencyKey,
      customerName,
      customerPhone,
      deliveryAddress,
      deliveryReference,
      zoneId: zoneId || null,
      customerCep,
      paymentMethod: body.paymentMethod,
      paymentChangeFor: paymentChangeFor || null,
      notes: notes || null,
      items,
    },
  }
}
