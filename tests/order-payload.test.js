import { describe, it, expect } from 'vitest'
import { validateOrderPayload } from '../api/lib/orderPayload.js'

const base = {
  idempotencyKey: 'test-key-123456',
  customerName: 'Cliente Teste',
  customerPhone: '21999999999',
  deliveryAddress: 'Rua Canarinhos, 663',
  deliveryReference: 'Portao verde',
  zoneId: 'zone-1',
  paymentMethod: 'pix_delivery',
  items: [{ productId: 'combo-1', quantity: 1, optionIds: [] }],
}

describe('validateOrderPayload', () => {
  it('aceita payload mínimo válido', () => {
    const result = validateOrderPayload(base)
    expect(result.ok).toBe(true)
    expect(result.payload.items).toHaveLength(1)
    expect(result.payload).not.toHaveProperty('unitPriceCents')
  })

  it('recusa sacola vazia e zona ausente', () => {
    expect(validateOrderPayload({ ...base, items: [] }).code).toBe('EMPTY_CART')
    expect(validateOrderPayload({ ...base, zoneId: '' }).code).toBe('DELIVERY_ZONE_UNAVAILABLE')
  })

  it('recusa idempotency curta e pagamento inválido', () => {
    expect(validateOrderPayload({ ...base, idempotencyKey: 'abc' }).code).toBe('INVALID_IDEMPOTENCY_KEY')
    expect(validateOrderPayload({ ...base, paymentMethod: 'boleto' }).code).toBe('INVALID_PAYMENT_METHOD')
  })

  it('recusa quantidades fracionárias em vez de arredondá-las para baixo', () => {
    expect(validateOrderPayload({
      ...base,
      items: [{ productId: 'combo-1', quantity: 1.5, optionIds: [] }],
    }).code).toBe('INVALID_QUANTITY')
  })

  it('recusa opcionais malformados em vez de descartá-los', () => {
    expect(validateOrderPayload({
      ...base,
      items: [{ productId: 'combo-1', quantity: 1, optionIds: 'option-1' }],
    }).code).toBe('INVALID_OPTIONS')
    expect(validateOrderPayload({
      ...base,
      items: [{ productId: 'combo-1', quantity: 1, optionIds: [null] }],
    }).code).toBe('INVALID_OPTIONS')
  })

  it('recusa item que não seja objeto', () => {
    expect(validateOrderPayload({ ...base, items: [null] }).code).toBe('PRODUCT_UNAVAILABLE')
  })
})


describe('validateOrderPayload hardening', () => {
  it('rejects duplicate option ids before calling the database', () => {
    expect(validateOrderPayload({
      ...base,
      items: [{ productId: 'combo-1', quantity: 1, optionIds: ['bacon', 'bacon'] }],
    }).code).toBe('DUPLICATE_OPTIONS')
  })

  it('requires integer quantities and bounded identifiers', () => {
    expect(validateOrderPayload({
      ...base,
      items: [{ productId: 'combo-1', quantity: '2', optionIds: [] }],
    }).code).toBe('INVALID_QUANTITY')
    expect(validateOrderPayload({
      ...base,
      items: [{ productId: 'x'.repeat(81), quantity: 1, optionIds: [] }],
    }).code).toBe('PRODUCT_UNAVAILABLE')
  })

  it('bounds optional text and rejects non-string values', () => {
    expect(validateOrderPayload({ ...base, notes: 'x'.repeat(401) }).code).toBe('INVALID_ORDER_PAYLOAD')
    expect(validateOrderPayload({ ...base, paymentChangeFor: { amount: 20 } }).code).toBe('INVALID_ORDER_PAYLOAD')
  })

  it('does not retain change-for text for non-cash payments', () => {
    const result = validateOrderPayload({ ...base, paymentChangeFor: 'R$ 100' })
    expect(result.ok).toBe(true)
    expect(result.payload.paymentChangeFor).toBeNull()
  })
})


it('rejects option identifiers that become duplicates after trimming', () => {
  expect(validateOrderPayload({
    ...base,
    items: [{ productId: 'combo-1', quantity: 1, optionIds: ['bacon', ' bacon '] }],
  }).code).toBe('DUPLICATE_OPTIONS')
})
