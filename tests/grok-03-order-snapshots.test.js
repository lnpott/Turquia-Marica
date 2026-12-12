import { describe, expect, it } from 'vitest'
import { mapRpcError, normalizeOrderItem, normalizeRpcResult } from '../api/orders.js'
import { buildOrderWhatsAppUrl } from '../src/services/whatsappOrder.js'

describe('GROK-03 order option snapshots', () => {
  it.each([
    'OPTION_SELECTION_LIMIT',
    'DUPLICATE_OPTIONS',
    'INVALID_ORDER_ITEM',
    'INVALID_ORDER_PAYLOAD',
  ])('maps %s to a business validation error', (code) => {
    const mapped = mapRpcError({ message: `P0001: ${code}`, code: '22023' })
    expect(mapped.status).toBe(400)
    expect(mapped.reason).toBe(code)
    expect(mapped.message).toBeTruthy()
  })

  it('normalizes RPC snake_case snapshots into the HTTP contract', () => {
    expect(normalizeOrderItem({
      product_id: 'combo-1',
      product_name: 'Combo Turquia',
      quantity: 2,
      unit_price_cents: 1412,
      total_price_cents: 3224,
      selected_options: ['opt-bacon'],
      option_snapshots: [{
        option_id: 'opt-bacon',
        option_name: 'Bacon extra',
        unit_price_cents: 200,
        quantity: 2,
        total_price_cents: 400,
      }],
    })).toEqual({
      productId: 'combo-1',
      name: 'Combo Turquia',
      quantity: 2,
      unitPriceCents: 1412,
      lineCents: 3224,
      selectedOptions: ['opt-bacon'],
      optionSnapshots: [{
        optionId: 'opt-bacon',
        optionName: 'Bacon extra',
        unitPriceCents: 200,
        quantity: 2,
        totalPriceCents: 400,
      }],
    })
  })

  it('derives option totals for fresh RPC snapshots that omit total_price_cents', () => {
    const item = normalizeOrderItem({
      product_id: 'combo-1',
      product_name: 'Combo Turquia',
      quantity: 3,
      option_snapshots: [{
        option_id: 'opt-bacon',
        option_name: 'Bacon extra',
        unit_price_cents: 175,
      }],
    })

    expect(item.optionSnapshots).toEqual([{
      optionId: 'opt-bacon',
      optionName: 'Bacon extra',
      unitPriceCents: 175,
      quantity: 3,
      totalPriceCents: 525,
    }])
  })

  it('keeps legacy order items valid with an empty snapshot list', () => {
    expect(normalizeOrderItem({
      product_id: 'combo-1',
      product_name: 'Combo legado',
      quantity: 1,
      unit_price_cents: 1412,
      total_price_cents: 1412,
    }).optionSnapshots).toEqual([])
  })

  it('includes the immutable option snapshot in the WhatsApp message', () => {
    const url = buildOrderWhatsAppUrl({
      orderNumber: 43,
      subtotalCents: 1812,
      deliveryFeeCents: 500,
      totalCents: 2312,
      items: [{
        name: 'Combo Turquia',
        quantity: 1,
        optionSnapshots: [{
          optionName: 'Bacon extra',
          quantity: 1,
          totalPriceCents: 400,
        }],
      }],
    })
    const message = decodeURIComponent(url.split('?text=')[1])
    expect(message).toContain('+ 1x Bacon extra')
    expect(message).toContain('R$ 4,00')
  })
})


describe('RPC response contract', () => {
  it('accepts a valid object response and preserves replay metadata', () => {
    const result = normalizeRpcResult({
      replay: true,
      orderId: 'order-123',
      orderNumber: 42,
      subtotalCents: 2000,
      deliveryFeeCents: 500,
      totalCents: 2500,
      createdAt: '2026-12-12T12:00:00.000Z',
      items: [],
    })
    expect(result).toMatchObject({ replay: true, orderNumber: 42, totalCents: 2500 })
  })

  it('parses JSON string responses from PostgREST', () => {
    const payload = {
      replay: false,
      orderId: 'order-123',
      orderNumber: 42,
      subtotalCents: 2000,
      deliveryFeeCents: 500,
      totalCents: 2500,
      createdAt: '2026-12-12T12:00:00.000Z',
      items: [],
    }
    expect(normalizeRpcResult(JSON.stringify(payload))).toMatchObject(payload)
  })

  it.each([
    null,
    'not-json',
    {},
    { orderId: 'x', orderNumber: 1, subtotalCents: 100, deliveryFeeCents: 50, totalCents: 151, createdAt: '2026-12-12T12:00:00.000Z', items: [] },
    { orderId: 'x', orderNumber: 1, subtotalCents: 100, deliveryFeeCents: 50, totalCents: 150, createdAt: 'invalid', items: [] },
    { orderId: 'x', orderNumber: 1, subtotalCents: 100, deliveryFeeCents: 50, totalCents: 150, createdAt: '2026-12-12T12:00:00.000Z', items: {} },
  ])('rejects malformed RPC result %#', (data) => {
    expect(normalizeRpcResult(data)).toBeNull()
  })
})
