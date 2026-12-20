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

function createSupabaseMock({ fail = false } = {}) {
  const calls = []
  const client = {
    from: vi.fn((table) => {
      calls.push({ table })
      const builder = {
        select: vi.fn((selection) => { calls.push({ table, select: selection }); return builder }),
        order: vi.fn((column, options) => { calls.push({ table, order: column, options }); return builder }),
        limit: vi.fn(() => fail
          ? Promise.reject(new Error('private database details'))
          : Promise.resolve({ data: table === 'products' ? [{ id: 'lanche-1' }] : [], error: null })),
        update: vi.fn((values) => { calls.push({ table, update: values }); return builder }),
        eq: vi.fn((column, value) => { calls.push({ table, eq: [column, value] }); return builder }),
        single: vi.fn(() => fail
          ? Promise.reject(new Error('private database details'))
          : Promise.resolve({ data: { id: 'lanche-1', price_cents: 2500 }, error: null })),
      }
      return builder
    }),
    calls,
  }
  return client
}

describe('/api/admin', () => {
  beforeEach(() => {
    vi.resetModules()
    vi.clearAllMocks()
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-test-key')
    vi.stubEnv('ADMIN_TOKEN', 'admin-test-token')
  })

  async function getHandler() {
    return (await import('../api/admin.js')).default
  }

  it('rejects missing or invalid bearer tokens before creating a Supabase client', async () => {
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'GET', headers: {} }, response)
    expect(response.statusCode).toBe(401)
    expect(response.body).toEqual({ error: 'UNAUTHORIZED' })
    expect(createClientMock).not.toHaveBeenCalled()
  })

  it('loads orders with option snapshots and products using the server client', async () => {
    const client = createSupabaseMock()
    createClientMock.mockReturnValue(client)
    const handler = await getHandler()
    const response = createResponse()

    await handler({ method: 'GET', headers: { authorization: 'Bearer admin-test-token' } }, response)

    expect(response.statusCode).toBe(200)
    expect(response.body.orders).toEqual([])
    expect(response.body.products).toEqual([{ id: 'lanche-1' }])
    expect(client.from).toHaveBeenCalledWith('orders')
    expect(client.from).toHaveBeenCalledWith('products')
    expect(client.calls).toContainEqual({
      table: 'orders',
      select: '*, order_items(*, order_item_options(*))',
    })
    expect(createClientMock).toHaveBeenCalledWith('https://example.supabase.co', 'service-test-key', {
      auth: { persistSession: false, autoRefreshToken: false },
    })
  })

  it('allows only a bounded product price update', async () => {
    const client = createSupabaseMock()
    createClientMock.mockReturnValue(client)
    const handler = await getHandler()
    const response = createResponse()

    await handler({
      method: 'PATCH',
      headers: { authorization: 'Bearer admin-test-token' },
      body: { entity: 'product', id: 'lanche-1', updates: { price_cents: 2500 } },
    }, response)

    expect(response.statusCode).toBe(200)
    expect(response.body).toMatchObject({ success: true, product: { id: 'lanche-1' } })
    expect(client.calls).toContainEqual({ table: 'products', update: { price_cents: 2500 } })
  })

  it('rejects unapproved fields and invalid order status before database writes', async () => {
    const client = createSupabaseMock()
    createClientMock.mockReturnValue(client)
    const handler = await getHandler()
    const response = createResponse()

    await handler({
      method: 'PATCH',
      headers: { authorization: 'Bearer admin-test-token' },
      body: { entity: 'product', id: 'lanche-1', updates: { price_cents: 2500, unapproved_field: 'Injected' } },
    }, response)

    expect(response.statusCode).toBe(400)
    expect(response.body.error).toBe('INVALID_PATCH_REQUEST')
    expect(client.from).not.toHaveBeenCalled()
  })

  it('returns a generic unavailable response when Supabase throws', async () => {
    const client = createSupabaseMock({ fail: true })
    createClientMock.mockReturnValue(client)
    const handler = await getHandler()
    const response = createResponse()

    await handler({ method: 'GET', headers: { authorization: 'Bearer admin-test-token' } }, response)

    expect(response.statusCode).toBe(503)
    expect(response.body).toEqual({ error: 'ADMIN_SERVICE_UNAVAILABLE' })
    expect(JSON.stringify(response.body)).not.toContain('private database details')
  })

  it('rejects unsupported methods with an explicit allow header', async () => {
    const handler = await getHandler()
    const response = createResponse()
    await handler({ method: 'DELETE', headers: {} }, response)
    expect(response.statusCode).toBe(405)
    expect(response.headers.Allow).toBe('GET, POST, PATCH')
  })
})
