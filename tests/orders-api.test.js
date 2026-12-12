
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { createClientMock } = vi.hoisted(() => ({ createClientMock: vi.fn() }))
vi.mock('@supabase/supabase-js', () => ({ createClient: createClientMock }))

function createResponse() {
  return {
    headers: {},
    statusCode: null,
    body: null,
    setHeader(name, value) { this.headers[name] = value },
    status(code) { this.statusCode = code; return this },
    json(body) { this.body = body; return this },
  }
}

const validRpcResult = {
  replay: false,
  orderId: 'order-uuid',
  orderNumber: 52,
  subtotalCents: 2000,
  deliveryFeeCents: 500,
  totalCents: 2500,
  createdAt: '2026-12-12T12:00:00.000Z',
  items: [{
    product_id: 'lanche-1',
    product_name: 'Lanche teste',
    quantity: 1,
    unit_price_cents: 2000,
    total_price_cents: 2000,
    selected_options: [],
    option_snapshots: [],
  }],
}

describe('/api/orders', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-test-key')
    vi.stubEnv('CHECKOUT_ENABLED', 'true')
  })

  async function getHandler() {
    return (await import('../api/orders.js')).default
  }

  const validBody = {
    idempotencyKey: 'test-order-key-123',
    customerName: 'Cliente Teste',
    customerPhone: '21999999999',
    deliveryAddress: 'Rua de Teste, 123',
    deliveryReference: 'Portao azul',
    zoneId: 'zona-teste',
    paymentMethod: 'pix_delivery',
    items: [{ productId: 'lanche-1', quantity: 1, optionIds: [] }],
  }

  it('rejects unsupported methods without contacting Supabase', async () => {
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'GET' }, response)
    expect(response.statusCode).toBe(405)
    expect(response.headers.Allow).toBe('POST')
    expect(createClientMock).not.toHaveBeenCalled()
  })

  it('keeps order creation disabled unless the server-side flag is explicitly true', async () => {
    vi.stubEnv('CHECKOUT_ENABLED', 'false')
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'POST', body: validBody }, response)
    expect(response.statusCode).toBe(503)
    expect(response.body).toMatchObject({ error: 'CHECKOUT_DISABLED' })
    expect(createClientMock).not.toHaveBeenCalled()
  })

  it('rejects malformed JSON without contacting Supabase', async () => {
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'POST', body: '{invalid' }, response)
    expect(response.statusCode).toBe(400)
    expect(response.body.reason).toBe('INVALID_JSON')
    expect(createClientMock).not.toHaveBeenCalled()
  })

  it('does not call the RPC for duplicate option identifiers', async () => {
    const rpc = vi.fn()
    createClientMock.mockReturnValue({ rpc })
    const handler = await getHandler()
    const response = createResponse()
    await handler({
      method: 'POST',
      body: {
        ...validBody,
        items: [{ productId: 'lanche-1', quantity: 1, optionIds: ['extra-a', 'extra-a'] }],
      },
    }, response)
    expect(response.statusCode).toBe(400)
    expect(response.body.reason).toBe('DUPLICATE_OPTIONS')
    expect(rpc).not.toHaveBeenCalled()
  })

  it('returns 201 for a valid new order and exposes only normalized server totals', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: validRpcResult, error: null })
    createClientMock.mockReturnValue({ rpc })
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'POST', body: { ...validBody, subtotalCents: 1, totalCents: 1 } }, response)

    expect(response.statusCode).toBe(201)
    expect(response.body).toMatchObject({
      success: true,
      replay: false,
      orderNumber: 52,
      subtotalCents: 2000,
      deliveryFeeCents: 500,
      totalCents: 2500,
    })
    expect(rpc).toHaveBeenCalledWith('create_order', expect.objectContaining({
      payload: expect.not.objectContaining({ subtotalCents: 1, totalCents: 1 }),
    }))
  })

  it('returns 200 for an idempotent replay', async () => {
    const rpc = vi.fn().mockResolvedValue({ data: { ...validRpcResult, replay: true }, error: null })
    createClientMock.mockReturnValue({ rpc })
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'POST', body: validBody }, response)
    expect(response.statusCode).toBe(200)
    expect(response.body.replay).toBe(true)
  })

  it('never reports success when the RPC response is malformed', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: { ...validRpcResult, totalCents: 999999 },
      error: null,
    })
    createClientMock.mockReturnValue({ rpc })
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'POST', body: validBody }, response)
    expect(response.statusCode).toBe(502)
    expect(response.body).not.toHaveProperty('success')
    expect(response.body).toMatchObject({
      error: 'ORDER_REJECTED',
      reason: 'INVALID_RPC_RESPONSE',
    })
  })

  it('returns a safe server error for an RPC failure', async () => {
    const rpc = vi.fn().mockResolvedValue({
      data: null,
      error: { message: 'permission denied', code: '42501' },
    })
    createClientMock.mockReturnValue({ rpc })
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'POST', body: validBody }, response)
    expect(response.statusCode).toBe(503)
    expect(response.body.reason).toBe('RPC_PERMISSION_DENIED')
  })
})
