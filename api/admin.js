import process from 'node:process'
import { Buffer } from 'node:buffer'
import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { cleanEnv } from './lib/cleanEnv.js'
import { isValidOrderId, isValidProductId } from './lib/adminValidation.js'

const PRODUCT_STATUSES = new Set(['active', 'out_of_stock', 'hidden'])
const ORDER_STATUSES = new Set(['pending', 'confirmed', 'preparing', 'dispatched', 'delivered', 'cancelled'])
const MAX_PRICE_CENTS = 1_000_000

function sendJson(response, statusCode, payload) {
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  response.setHeader('Cache-Control', 'no-store')
  return response.status(statusCode).json(payload)
}

function isValidAdminToken(provided, expectedToken) {
  if (!expectedToken || typeof provided !== 'string' || provided.length === 0) return false
  const expected = Buffer.from(expectedToken)
  const actual = Buffer.from(provided)
  if (expected.length !== actual.length) {
    timingSafeEqual(expected, expected)
    return false
  }
  return timingSafeEqual(expected, actual)
}

function isValidPrice(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= MAX_PRICE_CENTS
}

function logAdminFailure(action, error) {
  process.stderr.write(`[admin] ${action} failed ${JSON.stringify({
    code: error?.code || null,
    errorType: error?.name || 'Error',
  })}\\n`)
}

export default async function handler(request, response) {
  if (request.method !== 'GET' && request.method !== 'PATCH') {
    response.setHeader('Allow', 'GET, PATCH')
    return sendJson(response, 405, { error: 'METHOD_NOT_ALLOWED' })
  }

  const supabaseUrl = cleanEnv(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL)
  const supabaseServiceRole = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY)
  const adminToken = cleanEnv(process.env.ADMIN_TOKEN)

  if (!supabaseUrl || !supabaseServiceRole) {
    return sendJson(response, 503, { error: 'SUPABASE_NOT_CONFIGURED' })
  }
  if (!adminToken) return sendJson(response, 503, { error: 'ADMIN_TOKEN_NOT_CONFIGURED' })

  const authorization = request.headers?.authorization
  const token = typeof authorization === 'string'
    ? authorization.replace(/^Bearer\\s+/i, '').trim()
    : ''
  if (!isValidAdminToken(token, adminToken)) return sendJson(response, 401, { error: 'UNAUTHORIZED' })

  try {
    const supabaseServer = createClient(supabaseUrl, supabaseServiceRole, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    if (request.method === 'GET') {
      const [ordersResult, productsResult] = await Promise.all([
        supabaseServer
          .from('orders')
          .select('*, order_items(*, order_item_options(*))')
          .order('created_at', { ascending: false })
          .limit(50),
        supabaseServer
          .from('products')
          .select('*')
          .order('display_order', { ascending: true })
          .limit(500),
      ])

      if (ordersResult.error || productsResult.error) {
        logAdminFailure('fetch', ordersResult.error || productsResult.error)
        return sendJson(response, 503, { error: 'FETCH_FAILED' })
      }
      return sendJson(response, 200, {
        orders: ordersResult.data || [],
        products: productsResult.data || [],
      })
    }

    const body = request.body
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
    }

    const { entity, id, updates } = body
    const validId = entity === 'product'
      ? isValidProductId(id)
      : entity === 'order'
        ? isValidOrderId(id)
        : false
    if (!validId || !updates || typeof updates !== 'object' || Array.isArray(updates)) {
      return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
    }

    if (entity === 'product') {
      const keys = Object.keys(updates)
      if (keys.length !== 1 || !['price_cents', 'status'].includes(keys[0])) {
        return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
      }
      const allowed = {}
      if ('price_cents' in updates) {
        if (!isValidPrice(updates.price_cents)) return sendJson(response, 400, { error: 'INVALID_PRICE' })
        allowed.price_cents = updates.price_cents
      }
      if ('status' in updates) {
        if (typeof updates.status !== 'string' || !PRODUCT_STATUSES.has(updates.status)) {
          return sendJson(response, 400, { error: 'INVALID_PRODUCT_STATUS' })
        }
        allowed.status = updates.status
      }

      const { data, error } = await supabaseServer
        .from('products')
        .update(allowed)
        .eq('id', id)
        .select()
        .single()
      if (error) {
        logAdminFailure('product_update', error)
        return sendJson(response, error.code === 'PGRST116' ? 404 : 503, { error: 'PRODUCT_UPDATE_FAILED' })
      }
      return sendJson(response, 200, { success: true, product: data })
    }

    if (entity === 'order') {
      if (Object.keys(updates).length !== 1 || !('status' in updates) ||
          typeof updates.status !== 'string' || !ORDER_STATUSES.has(updates.status)) {
        return sendJson(response, 400, { error: 'INVALID_ORDER_STATUS' })
      }

      const { data, error } = await supabaseServer
        .from('orders')
        .update({ status: updates.status })
        .eq('id', id)
        .select()
        .single()
      if (error) {
        logAdminFailure('order_update', error)
        return sendJson(response, error.code === 'PGRST116' ? 404 : 503, { error: 'ORDER_UPDATE_FAILED' })
      }
      return sendJson(response, 200, { success: true, order: data })
    }

    return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
  } catch (error) {
    logAdminFailure('request', error)
    return sendJson(response, 503, { error: 'ADMIN_SERVICE_UNAVAILABLE' })
  }
}
