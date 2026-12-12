import process from 'node:process'
import { createClient } from '@supabase/supabase-js'
import { cleanEnv } from './lib/cleanEnv.js'

function sendJson(response, statusCode, payload) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  return response.status(statusCode).json(payload)
}

/**
 * Read-only readiness probe.
 * Verifies the same Data API surfaces used by the public catalog and admin UI.
 * limit(0) validates table/relationship access without reading customer/order rows.
 */
const publicCatalogProbes = [
  { table: 'categories', selection: 'id' },
  { table: 'products', selection: 'id, product_option_groups(id, product_options(id))' },
  { table: 'delivery_zones', selection: 'id' },
]

const publicOrderDenialProbes = ['orders', 'order_items', 'order_item_options']

const serverAdminProbes = [
  { table: 'orders', selection: 'id, order_items(id, order_item_options(id))' },
  { table: 'products', selection: 'id' },
]

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return sendJson(response, 405, { status: 'error', reason: 'METHOD_NOT_ALLOWED' })
  }

  const supabaseUrl = cleanEnv(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL)
  const anonKey = cleanEnv(process.env.VITE_SUPABASE_ANON_KEY)
  const serviceRoleKey = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY)

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return sendJson(response, 503, { status: 'not_ready', reason: 'MISSING_SUPABASE_ENV' })
  }

  try {
    const publicClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const serverClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const [catalogResults, publicOrderResults, serverResults] = await Promise.all([
      Promise.all(publicCatalogProbes.map(async (probe) => {
        const { error } = await publicClient.from(probe.table).select(probe.selection).limit(0)
        return { ...probe, error }
      })),
      Promise.all(publicOrderDenialProbes.map(async (table) => {
        const { error } = await publicClient.from(table).select('id').limit(0)
        return { table, error }
      })),
      Promise.all(serverAdminProbes.map(async (probe) => {
        const { error } = await serverClient.from(probe.table).select(probe.selection).limit(0)
        return { ...probe, error }
      })),
    ])

    const failedCatalog = catalogResults.find((result) => result.error)
    if (failedCatalog) {
      process.stderr.write(`[ready] Public catalog probe failed ${JSON.stringify({
        table: failedCatalog.table,
        code: failedCatalog.error?.code || null,
      })}\\n`)
      return sendJson(response, 503, { status: 'not_ready', reason: 'PUBLIC_DATA_API_UNAVAILABLE' })
    }

    const publicOrderLeak = publicOrderResults.find((result) => !result.error)
    if (publicOrderLeak) {
      process.stderr.write(`[ready] Public order access unexpectedly allowed ${JSON.stringify({
        table: publicOrderLeak.table,
      })}\\n`)
      return sendJson(response, 503, { status: 'not_ready', reason: 'PUBLIC_ORDER_ACCESS_NOT_RESTRICTED' })
    }

    const failedServer = serverResults.find((result) => result.error)
    if (failedServer) {
      process.stderr.write(`[ready] Server admin probe failed ${JSON.stringify({
        table: failedServer.table,
        code: failedServer.error?.code || null,
      })}\\n`)
      return sendJson(response, 503, { status: 'not_ready', reason: 'SERVER_DATA_API_UNAVAILABLE' })
    }

    return sendJson(response, 200, {
      status: 'ready',
      service: 'turquia-lanches',
      checkoutEnabled: cleanEnv(process.env.CHECKOUT_ENABLED).toLowerCase() === 'true',
      checks: { publicCatalog: 'ok', publicOrders: 'blocked', serverAdmin: 'ok' },
      timestamp: new Date().toISOString(),
    })
  } catch (error) {
    process.stderr.write(`[ready] Supabase connection failed ${JSON.stringify({
      errorType: error?.name || 'Error',
    })}\n`)
    return sendJson(response, 503, { status: 'not_ready', reason: 'SUPABASE_UNREACHABLE' })
  }
}
