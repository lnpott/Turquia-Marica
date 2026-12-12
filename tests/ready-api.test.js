import { beforeEach, describe, expect, it, vi } from 'vitest'

const { createClientMock } = vi.hoisted(() => ({ createClientMock: vi.fn() }))
vi.mock('@supabase/supabase-js', () => ({ createClient: createClientMock }))

import handler from '../api/ready.js'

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

function createSupabaseMock({ failedTable = null, deniedTables = [] } = {}) {
  return {
    from: vi.fn((table) => {
      const builder = {
        select: vi.fn(() => builder),
        limit: vi.fn(async () => ({
          data: [],
          error: table === failedTable
            ? { code: 'PGRST205' }
            : deniedTables.includes(table)
              ? { code: '42501' }
              : null,
        })),
      }
      return builder
    }),
  }
}

describe('GET /api/ready', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'anon-test-key')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-test-key')
    vi.stubEnv('CHECKOUT_ENABLED', 'false')
  })

  it('confirma acesso público ao catálogo e acesso backend às relações administrativas', async () => {
    const publicClient = createSupabaseMock({ deniedTables: ['orders', 'order_items', 'order_item_options'] })
    const serverClient = createSupabaseMock()
    createClientMock.mockImplementation((_url, key) => key === 'anon-test-key' ? publicClient : serverClient)
    const response = createResponse()

    await handler({ method: 'GET' }, response)

    expect(response.statusCode).toBe(200)
    expect(response.body).toMatchObject({
      status: 'ready',
      checkoutEnabled: false,
      checks: { publicCatalog: 'ok', publicOrders: 'blocked', serverAdmin: 'ok' },
    })
    expect(createClientMock).toHaveBeenCalledTimes(2)
    expect(publicClient.from).toHaveBeenCalledWith('categories')
    expect(publicClient.from).toHaveBeenCalledWith('products')
    expect(publicClient.from).toHaveBeenCalledWith('delivery_zones')
    expect(publicClient.from).toHaveBeenCalledWith('orders')
    expect(publicClient.from).toHaveBeenCalledWith('order_items')
    expect(publicClient.from).toHaveBeenCalledWith('order_item_options')
    expect(serverClient.from).toHaveBeenCalledWith('orders')
  })

  it('expõe o estado do kill switch sem revelar configuração interna', async () => {
    vi.stubEnv('CHECKOUT_ENABLED', 'true')
    const publicClient = createSupabaseMock({ deniedTables: ['orders', 'order_items', 'order_item_options'] })
    const serverClient = createSupabaseMock()
    createClientMock.mockImplementation((_url, key) => key === 'anon-test-key' ? publicClient : serverClient)
    const response = createResponse()

    await handler({ method: 'GET' }, response)

    expect(response.statusCode).toBe(200)
    expect(response.body.checkoutEnabled).toBe(true)
  })

  it('retorna 503 sem configuração Supabase e não cria clientes', async () => {
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '')
    const response = createResponse()

    await handler({ method: 'GET' }, response)

    expect(response.statusCode).toBe(503)
    expect(response.body.reason).toBe('MISSING_SUPABASE_ENV')
    expect(createClientMock).not.toHaveBeenCalled()
  })

  it('identifica indisponibilidade da Data API pública sem expor detalhes internos', async () => {
    const publicClient = createSupabaseMock({ failedTable: 'categories', deniedTables: ['orders', 'order_items', 'order_item_options'] })
    const serverClient = createSupabaseMock()
    createClientMock.mockImplementation((_url, key) => key === 'anon-test-key' ? publicClient : serverClient)
    const response = createResponse()

    await handler({ method: 'GET' }, response)

    expect(response.statusCode).toBe(503)
    expect(response.body).toEqual({ status: 'not_ready', reason: 'PUBLIC_DATA_API_UNAVAILABLE' })
  })

  it('falha se o cliente anônimo conseguir acessar qualquer tabela de pedidos', async () => {
    const publicClient = createSupabaseMock()
    const serverClient = createSupabaseMock()
    createClientMock.mockImplementation((_url, key) => key === 'anon-test-key' ? publicClient : serverClient)
    const response = createResponse()

    await handler({ method: 'GET' }, response)

    expect(response.statusCode).toBe(503)
    expect(response.body).toEqual({ status: 'not_ready', reason: 'PUBLIC_ORDER_ACCESS_NOT_RESTRICTED' })
  })

  it('identifica indisponibilidade das tabelas administrativas backend-only', async () => {
    const publicClient = createSupabaseMock({ deniedTables: ['orders', 'order_items', 'order_item_options'] })
    const serverClient = createSupabaseMock({ failedTable: 'orders' })
    createClientMock.mockImplementation((_url, key) => key === 'anon-test-key' ? publicClient : serverClient)
    const response = createResponse()

    await handler({ method: 'GET' }, response)

    expect(response.statusCode).toBe(503)
    expect(response.body).toEqual({ status: 'not_ready', reason: 'SERVER_DATA_API_UNAVAILABLE' })
  })

  it('rejeita métodos diferentes de GET', async () => {
    const response = createResponse()

    await handler({ method: 'POST' }, response)

    expect(response.statusCode).toBe(405)
    expect(response.headers.Allow).toBe('GET')
    expect(createClientMock).not.toHaveBeenCalled()
  })
})
