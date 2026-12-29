import process from 'node:process'
import { Buffer } from 'node:buffer'
import { timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import { cleanEnv } from './lib/cleanEnv.js'
import { isValidOrderId, isValidProductId } from './lib/adminValidation.js'

const PRODUCT_STATUSES = new Set(['active', 'out_of_stock', 'hidden'])
const ORDER_STATUSES = new Set(['pending', 'confirmed', 'preparing', 'dispatched', 'delivered', 'cancelled'])
const ORDER_TRANSITIONS = {
  pending: new Set(['pending', 'confirmed', 'cancelled']),
  confirmed: new Set(['confirmed', 'preparing', 'cancelled']),
  preparing: new Set(['preparing', 'dispatched', 'cancelled']),
  dispatched: new Set(['dispatched', 'delivered', 'cancelled']),
  delivered: new Set(['delivered']),
  cancelled: new Set(['cancelled']),
}
const MAX_PRICE_CENTS = 1_000_000

function isValidImageUrl(value) {
  if (value === null || value === '') return true
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  return trimmed === '' || trimmed.startsWith('/') || /^https?:\/\/.+/i.test(trimmed)
}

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
  if (request.method !== 'GET' && request.method !== 'PATCH' && request.method !== 'POST') {
    response.setHeader('Allow', 'GET, POST, PATCH')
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
    ? authorization.replace(/^Bearer\s+/i, '').trim()
    : ''
  if (!isValidAdminToken(token, adminToken)) return sendJson(response, 401, { error: 'UNAUTHORIZED' })

  try {
    const supabaseServer = createClient(supabaseUrl, supabaseServiceRole, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    if (request.method === 'GET') {
      const [ordersResult, productsResult, categoriesResult, groupsResult, optionsResult, zonesResult] = await Promise.all([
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
        supabaseServer
          .from('categories')
          .select('*')
          .order('display_order', { ascending: true })
          .limit(100),
        supabaseServer
          .from('product_option_groups')
          .select('*')
          .order('name', { ascending: true })
          .limit(500),
        supabaseServer
          .from('product_options')
          .select('*')
          .order('name', { ascending: true })
          .limit(1000),
        supabaseServer
          .from('delivery_zones')
          .select('*')
          .order('max_radius_km', { ascending: true })
          .limit(100),
      ])

      const firstError = ordersResult.error || productsResult.error || categoriesResult.error || groupsResult.error || optionsResult.error || zonesResult.error
      if (firstError) {
        logAdminFailure('fetch', firstError)
        return sendJson(response, 503, { error: 'FETCH_FAILED' })
      }
      return sendJson(response, 200, {
        orders: ordersResult.data || [],
        products: productsResult.data || [],
        categories: categoriesResult?.data || [],
        optionGroups: groupsResult?.data || [],
        options: optionsResult?.data || [],
        deliveryZones: zonesResult?.data || [],
      })
    }

    const body = request.body
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return sendJson(response, 400, { error: 'INVALID_REQUEST' })
    }

    if (request.method === 'POST') {
      const { entity, payload } = body
      if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
        return sendJson(response, 400, { error: 'INVALID_POST_REQUEST' })
      }

      if (entity === 'product') {
        const id = typeof payload.id === 'string' ? payload.id.trim() : ''
        const name = typeof payload.name === 'string' ? payload.name.trim() : ''
        const categoryId = typeof payload.category_id === 'string' ? payload.category_id.trim() : ''
        if (!isValidProductId(id) || !name || !categoryId || !isValidPrice(payload.price_cents)) {
          return sendJson(response, 400, { error: 'INVALID_PRODUCT_PAYLOAD' })
        }
        const status = PRODUCT_STATUSES.has(payload.status) ? payload.status : 'active'
        const rawImageUrl = typeof payload.image_url === 'string' ? payload.image_url.trim().slice(0, 500) || null : null
        if (!isValidImageUrl(rawImageUrl)) {
          return sendJson(response, 400, { error: 'INVALID_IMAGE_URL' })
        }
        const { data: catRow, error: catError } = await supabaseServer.from('categories').select('id').eq('id', categoryId).maybeSingle()
        if (catError || !catRow) {
          return sendJson(response, 400, { error: 'INVALID_CATEGORY' })
        }
        const insertRow = {
          id,
          name: name.slice(0, 120),
          category_id: categoryId,
          description: typeof payload.description === 'string' ? payload.description.trim().slice(0, 500) : '',
          price_cents: payload.price_cents,
          status,
          image_url: rawImageUrl,
          image_alt: typeof payload.image_alt === 'string' ? payload.image_alt.trim().slice(0, 200) || null : null,
          display_order: Number.isSafeInteger(payload.display_order) ? payload.display_order : 0,
        }
        const { data, error } = await supabaseServer.from('products').insert(insertRow).select().single()
        if (error) {
          logAdminFailure('product_create', error)
          return sendJson(response, error.code === '23505' ? 409 : 503, { error: 'PRODUCT_CREATE_FAILED' })
        }
        return sendJson(response, 201, { success: true, product: data })
      }

      if (entity === 'option_group') {
        const id = typeof payload.id === 'string' ? payload.id.trim() : ''
        const productId = typeof payload.product_id === 'string' ? payload.product_id.trim() : ''
        const name = typeof payload.name === 'string' ? payload.name.trim() : ''
        const minSel = Number.isSafeInteger(payload.min_selection) && payload.min_selection >= 0 ? payload.min_selection : 0
        const maxSel = Number.isSafeInteger(payload.max_selection) && payload.max_selection >= minSel ? payload.max_selection : Math.max(1, minSel)
        if (!isValidProductId(id) || !isValidProductId(productId) || !name) {
          return sendJson(response, 400, { error: 'INVALID_OPTION_GROUP_PAYLOAD' })
        }
        const { data, error } = await supabaseServer
          .from('product_option_groups')
          .insert({ id, product_id: productId, name: name.slice(0, 120), min_selection: minSel, max_selection: maxSel })
          .select()
          .single()
        if (error) {
          logAdminFailure('option_group_create', error)
          return sendJson(response, error.code === '23505' ? 409 : 503, { error: 'OPTION_GROUP_CREATE_FAILED' })
        }
        return sendJson(response, 201, { success: true, optionGroup: data })
      }

      if (entity === 'option') {
        const id = typeof payload.id === 'string' ? payload.id.trim() : ''
        const groupId = typeof payload.group_id === 'string' ? payload.group_id.trim() : ''
        const name = typeof payload.name === 'string' ? payload.name.trim() : ''
        if (!isValidProductId(id) || !isValidProductId(groupId) || !name || !isValidPrice(payload.price_cents ?? 0)) {
          return sendJson(response, 400, { error: 'INVALID_OPTION_PAYLOAD' })
        }
        const status = PRODUCT_STATUSES.has(payload.status) ? payload.status : 'active'
        const { data, error } = await supabaseServer
          .from('product_options')
          .insert({ id, group_id: groupId, name: name.slice(0, 120), price_cents: payload.price_cents ?? 0, status })
          .select()
          .single()
        if (error) {
          logAdminFailure('option_create', error)
          return sendJson(response, error.code === '23505' ? 409 : 503, { error: 'OPTION_CREATE_FAILED' })
        }
        return sendJson(response, 201, { success: true, option: data })
      }

      if (entity === 'delivery_zone') {
        const id = typeof payload.id === 'string' ? payload.id.trim() : ''
        const maxRadius = Number(payload.max_radius_km)
        const description = typeof payload.description === 'string' ? payload.description.trim() : ''
        if (!isValidProductId(id) || !Number.isFinite(maxRadius) || maxRadius <= 0 || maxRadius > 200 || !isValidPrice(payload.fee_cents)) {
          return sendJson(response, 400, { error: 'INVALID_DELIVERY_ZONE_PAYLOAD' })
        }
        const { data, error } = await supabaseServer
          .from('delivery_zones')
          .insert({
            id,
            max_radius_km: maxRadius,
            fee_cents: payload.fee_cents,
            description: description.slice(0, 200),
            active: payload.active !== false,
          })
          .select()
          .single()
        if (error) {
          logAdminFailure('delivery_zone_create', error)
          return sendJson(response, error.code === '23505' ? 409 : 503, { error: 'DELIVERY_ZONE_CREATE_FAILED' })
        }
        return sendJson(response, 201, { success: true, deliveryZone: data })
      }

      return sendJson(response, 400, { error: 'INVALID_POST_REQUEST' })
    }

    const { entity, id, updates } = body
    const validId = entity === 'order'
      ? isValidOrderId(id)
      : ['product', 'option_group', 'option', 'delivery_zone'].includes(entity)
        ? isValidProductId(id)
        : false
    if (!validId || !updates || typeof updates !== 'object' || Array.isArray(updates)) {
      return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
    }

    if (entity === 'product') {
      const allowedFields = new Set(['price_cents', 'status', 'name', 'description', 'category_id', 'image_url', 'image_alt', 'display_order'])
      const keys = Object.keys(updates)
      if (keys.length === 0 || keys.some((key) => !allowedFields.has(key))) {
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
      if ('name' in updates) {
        const name = typeof updates.name === 'string' ? updates.name.trim() : ''
        if (!name) return sendJson(response, 400, { error: 'INVALID_PRODUCT_NAME' })
        allowed.name = name.slice(0, 120)
      }
      if ('description' in updates) {
        allowed.description = typeof updates.description === 'string' ? updates.description.trim().slice(0, 500) : ''
      }
      if ('category_id' in updates) {
        const categoryId = typeof updates.category_id === 'string' ? updates.category_id.trim() : ''
        if (!categoryId) return sendJson(response, 400, { error: 'INVALID_CATEGORY' })
        const { data: catRow, error: catError } = await supabaseServer.from('categories').select('id').eq('id', categoryId).maybeSingle()
        if (catError || !catRow) return sendJson(response, 400, { error: 'INVALID_CATEGORY' })
        allowed.category_id = categoryId
      }
      if ('image_url' in updates) {
        const img = typeof updates.image_url === 'string' ? updates.image_url.trim().slice(0, 500) || null : null
        if (!isValidImageUrl(img)) return sendJson(response, 400, { error: 'INVALID_IMAGE_URL' })
        allowed.image_url = img
      }
      if ('image_alt' in updates) {
        allowed.image_alt = typeof updates.image_alt === 'string' ? updates.image_alt.trim().slice(0, 200) || null : null
      }
      if ('display_order' in updates) {
        if (!Number.isSafeInteger(updates.display_order)) return sendJson(response, 400, { error: 'INVALID_DISPLAY_ORDER' })
        allowed.display_order = updates.display_order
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
      const allowedKeys = new Set(['status', 'driver_name'])
      const keys = Object.keys(updates)
      if (keys.length === 0 || keys.some((k) => !allowedKeys.has(k))) {
        return sendJson(response, 400, { error: 'INVALID_ORDER_UPDATE' })
      }

      const { data: existingOrder, error: fetchOrderError } = await supabaseServer
        .from('orders')
        .select('id, status')
        .eq('id', id)
        .single()
      if (fetchOrderError || !existingOrder) {
        return sendJson(response, fetchOrderError?.code === 'PGRST116' ? 404 : 503, { error: 'ORDER_UPDATE_FAILED' })
      }

      const allowed = {}
      if ('status' in updates) {
        if (typeof updates.status !== 'string' || !ORDER_STATUSES.has(updates.status)) {
          return sendJson(response, 400, { error: 'INVALID_ORDER_STATUS' })
        }
        const allowedNext = ORDER_TRANSITIONS[existingOrder.status]
        if (allowedNext && !allowedNext.has(updates.status)) {
          return sendJson(response, 400, { error: 'INVALID_ORDER_TRANSITION' })
        }
        allowed.status = updates.status
      }
      if ('driver_name' in updates) {
        const name = typeof updates.driver_name === 'string' ? updates.driver_name.trim().slice(0, 80) : ''
        allowed.driver_name = name || null
      }
      if (Object.keys(allowed).length === 0) {
        return sendJson(response, 400, { error: 'INVALID_ORDER_UPDATE' })
      }

      const { data, error } = await supabaseServer
        .from('orders')
        .update(allowed)
        .eq('id', id)
        .select()
        .single()
      if (error) {
        logAdminFailure('order_update', error)
        return sendJson(response, error.code === 'PGRST116' ? 404 : 503, { error: 'ORDER_UPDATE_FAILED' })
      }
      return sendJson(response, 200, { success: true, order: data })
    }

    if (entity === 'option_group') {
      const allowed = {}
      if ('name' in updates) {
        const name = typeof updates.name === 'string' ? updates.name.trim() : ''
        if (!name) return sendJson(response, 400, { error: 'INVALID_OPTION_GROUP_NAME' })
        allowed.name = name.slice(0, 120)
      }
      if ('min_selection' in updates) {
        if (!Number.isSafeInteger(updates.min_selection) || updates.min_selection < 0) return sendJson(response, 400, { error: 'INVALID_MIN_SELECTION' })
        allowed.min_selection = updates.min_selection
      }
      if ('max_selection' in updates) {
        if (!Number.isSafeInteger(updates.max_selection) || updates.max_selection < 1) return sendJson(response, 400, { error: 'INVALID_MAX_SELECTION' })
        allowed.max_selection = updates.max_selection
      }
      if ('min_selection' in allowed && 'max_selection' in allowed && allowed.min_selection > allowed.max_selection) {
        return sendJson(response, 400, { error: 'INVALID_SELECTION_RANGE' })
      }
      if (Object.keys(allowed).length === 0) return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
      const { data, error } = await supabaseServer.from('product_option_groups').update(allowed).eq('id', id).select().single()
      if (error) {
        logAdminFailure('option_group_update', error)
        return sendJson(response, error.code === 'PGRST116' ? 404 : 503, { error: 'OPTION_GROUP_UPDATE_FAILED' })
      }
      return sendJson(response, 200, { success: true, optionGroup: data })
    }

    if (entity === 'option') {
      const allowed = {}
      if ('name' in updates) {
        const name = typeof updates.name === 'string' ? updates.name.trim() : ''
        if (!name) return sendJson(response, 400, { error: 'INVALID_OPTION_NAME' })
        allowed.name = name.slice(0, 120)
      }
      if ('price_cents' in updates) {
        if (!isValidPrice(updates.price_cents)) return sendJson(response, 400, { error: 'INVALID_PRICE' })
        allowed.price_cents = updates.price_cents
      }
      if ('status' in updates) {
        if (typeof updates.status !== 'string' || !PRODUCT_STATUSES.has(updates.status)) return sendJson(response, 400, { error: 'INVALID_OPTION_STATUS' })
        allowed.status = updates.status
      }
      if (Object.keys(allowed).length === 0) return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
      const { data, error } = await supabaseServer.from('product_options').update(allowed).eq('id', id).select().single()
      if (error) {
        logAdminFailure('option_update', error)
        return sendJson(response, error.code === 'PGRST116' ? 404 : 503, { error: 'OPTION_UPDATE_FAILED' })
      }
      return sendJson(response, 200, { success: true, option: data })
    }

    if (entity === 'delivery_zone') {
      const allowed = {}
      if ('description' in updates) {
        allowed.description = typeof updates.description === 'string' ? updates.description.trim().slice(0, 200) : ''
      }
      if ('max_radius_km' in updates) {
        const radius = Number(updates.max_radius_km)
        if (!Number.isFinite(radius) || radius <= 0 || radius > 200) return sendJson(response, 400, { error: 'INVALID_RADIUS' })
        allowed.max_radius_km = radius
      }
      if ('fee_cents' in updates) {
        if (!isValidPrice(updates.fee_cents)) return sendJson(response, 400, { error: 'INVALID_FEE' })
        allowed.fee_cents = updates.fee_cents
      }
      if ('active' in updates) {
        if (typeof updates.active !== 'boolean') return sendJson(response, 400, { error: 'INVALID_ACTIVE' })
        allowed.active = updates.active
      }
      if (Object.keys(allowed).length === 0) return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
      const { data, error } = await supabaseServer.from('delivery_zones').update(allowed).eq('id', id).select().single()
      if (error) {
        logAdminFailure('delivery_zone_update', error)
        return sendJson(response, error.code === 'PGRST116' ? 404 : 503, { error: 'DELIVERY_ZONE_UPDATE_FAILED' })
      }
      return sendJson(response, 200, { success: true, deliveryZone: data })
    }

    return sendJson(response, 400, { error: 'INVALID_PATCH_REQUEST' })
  } catch (error) {
    logAdminFailure('request', error)
    return sendJson(response, 503, { error: 'ADMIN_SERVICE_UNAVAILABLE' })
  }
}
