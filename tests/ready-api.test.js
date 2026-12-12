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

function createSupabaseMock(failedTable = null) {
  return {
    from: vi.fn((table) => {
      const builder = {
        select: vi.fn(() => builder),
        limit: vi.fn(async () => ({
          data: [],
          error: table === failedTable ? { code: 'PGRST205' } : null,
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
  })

  it('confirma acesso público ao catálogo e acesso backend às relações administrativas', async () => {
    const client = createSupabaseMock()
    createClientMock.mockReturnValue(client)
    const response = createResponse()

    await handler({ method: 'GET' }, response)

    expect(response.statusCode).toBe(200)
    expect(response.body).toMatchObject({
      status: 'ready',
      checks: { publicCatalog: 'ok', serverAdmin: 'ok' },
    })
    expect(createClientMock).toHaveBeenCalledTimes(2)
    expect(client.from).toHaveBeenCalledWith('categories')
    expect(client.from).toHaveBeenCalledWith('products')
    expect(client.from).toHaveBeenCalledWith('delivery_zones')
    expect(client.from).toHaveBeenCalledWith('orders')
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
    const publicClient = createSupabaseMock('categories')
    const serverClient = createSupabaseMock()
    createClientMock.mockImplementation((_url, key) => key === 'anon-test-key' ? publicClient : serverClient)
    const response = createResponse()

    await handler({ method: 'GET' }, response)

    expect(response.statusCode).toBe(503)
    expect(response.body).toEqual({ status: 'not_ready', reason: 'PUBLIC_DATA_API_UNAVAILABLE' })
  })

  it('identifica indisponibilidade das tabelas administrativas backend-only', async () => {
    const publicClient = createSupabaseMock()
    const serverClient = createSupabaseMock('orders')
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
