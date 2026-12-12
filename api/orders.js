import process from 'node:process'
import { Buffer } from 'node:buffer'
import { createClient } from '@supabase/supabase-js'
import { cleanEnv } from './lib/cleanEnv.js'
import { validateOrderPayload } from './lib/orderPayload.js'

const supabaseUrl = cleanEnv(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL)
const supabaseServiceRole = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY)

const ERRORS = {
  INVALID_JSON: [400, 'JSON inválido.'],
  INVALID_IDEMPOTENCY_KEY: [400, 'Identificador do pedido inválido.'],
  MISSING_CUSTOMER_FIELDS: [400, 'Nome, telefone, endereço e referência são obrigatórios.'],
  INVALID_PAYMENT_METHOD: [400, 'Forma de pagamento inválida.'],
  EMPTY_CART: [400, 'A sacola não pode estar vazia.'],
  INVALID_QUANTITY: [400, 'Quantidade inválida.'],
  DELIVERY_ZONE_UNAVAILABLE: [400, 'A zona de entrega não está ativa.'],
  PRODUCT_UNAVAILABLE: [400, 'Um produto da sacola não está disponível.'],
  OPTION_UNAVAILABLE: [400, 'Um opcional da sacola não está disponível.'],
  INVALID_OPTIONS: [400, 'Opcionais inválidos.'],
  OPTION_SELECTION_LIMIT: [400, 'A quantidade de opcionais selecionados está fora do limite permitido.'],
  DUPLICATE_OPTIONS: [400, 'O mesmo opcional foi selecionado mais de uma vez.'],
  INVALID_ORDER_ITEM: [400, 'Um item do pedido está inválido. Atualize a sacola e tente novamente.'],
  INVALID_ORDER_PAYLOAD: [400, 'Os dados do pedido estão inválidos. Revise as informações e tente novamente.'],
}

function sendJson(response, statusCode, payload) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  return response.status(statusCode).json(payload)
}

async function readBody(request) {
  if (request.body && typeof request.body === 'object' && !Buffer.isBuffer(request.body)) {
    return request.body
  }
  if (typeof request.body === 'string' && request.body.length > 0) {
    try {
      return JSON.parse(request.body)
    } catch {
      return null
    }
  }
  if (typeof request.json === 'function') {
    try {
      return await request.json()
    } catch {
      return null
    }
  }
  return {}
}

export function mapRpcError(error) {
  const message = `${error?.message || ''} ${error?.details || ''} ${error?.hint || ''}`
  const business = Object.keys(ERRORS).find((key) => key !== 'INVALID_JSON' && message.includes(key))
  if (business) {
    const [status, text] = ERRORS[business]
    return { status, message: text, reason: business, pgCode: error?.code || null }
  }

  if (/Invalid supabaseUrl|supabaseUrl.*(?:valid|http)/i.test(message)
    || /ByteString|outside the range of a 8-bit|invalid character.*header|header.*invalid character/i.test(message)) {
    return {
      status: 503,
      message: 'Configuração de conexão com o Supabase inválida. Verifique a URL e a chave de serviço nas variáveis do servidor.',
      reason: 'SERVER_CONFIG',
      pgCode: error?.code || null,
    }
  }

  if (/fetch failed|ECONNRESET|ENOTFOUND|ETIMEDOUT|network error|failed to fetch/i.test(message)) {
    return {
      status: 503,
      message: 'Não foi possível conectar ao Supabase. Tente novamente em instantes.',
      reason: 'SUPABASE_UNREACHABLE',
      pgCode: error?.code || null,
    }
  }

  if (/permission denied/i.test(message) || error?.code === '42501') {
    return {
      status: 503,
      message: 'Sem permissão para gravar pedido. Confira SUPABASE_SERVICE_ROLE_KEY e o GRANT da RPC create_order.',
      reason: 'RPC_PERMISSION_DENIED',
      pgCode: error?.code || null,
    }
  }

  if (/Could not find the function/i.test(message) || /schema cache/i.test(message) || error?.code === 'PGRST202') {
    return {
      status: 503,
      message: 'RPC create_order ausente ou fora do schema cache. Aplique a migration no Supabase e recarregue o schema.',
      reason: 'RPC_NOT_FOUND',
      pgCode: error?.code || null,
    }
  }

  if (/Invalid API key|JWT|expired/i.test(message)) {
    return {
      status: 503,
      message: 'Chave do Supabase inválida no servidor. Confira SUPABASE_SERVICE_ROLE_KEY na Vercel.',
      reason: 'INVALID_SERVICE_KEY',
      pgCode: error?.code || null,
    }
  }

  return {
    status: 500,
    message: 'Não foi possível gravar o pedido.',
    reason: 'RPC_FAILED',
    pgCode: error?.code || null,
  }
}

export function normalizeRpcResult(data) {
  let result = data
  if (typeof result === 'string') {
    try {
      result = JSON.parse(result)
    } catch {
      return null
    }
  }

  if (!result || typeof result !== 'object' || Array.isArray(result)) return null

  const { orderId, orderNumber, subtotalCents, deliveryFeeCents, totalCents, createdAt, items } = result
  const validCents = (value) => Number.isSafeInteger(value) && value >= 0
  if (
    typeof orderId !== 'string' || !orderId.trim() ||
    !Number.isSafeInteger(orderNumber) || orderNumber < 1 ||
    !validCents(subtotalCents) || !validCents(deliveryFeeCents) || !validCents(totalCents) ||
    !Number.isSafeInteger(subtotalCents + deliveryFeeCents) ||
    totalCents !== subtotalCents + deliveryFeeCents ||
    typeof createdAt !== 'string' || !Number.isFinite(Date.parse(createdAt)) ||
    !Array.isArray(items) ||
    items.some((item) => !item || typeof item !== 'object' || Array.isArray(item)) ||
    typeof result.replay !== 'boolean'
  ) {
    return null
  }

  return { ...result, replay: Boolean(result.replay) }
}

export function normalizeOrderItem(item = {}) {
  const snapshots = item.option_snapshots ?? item.optionSnapshots ?? item.order_item_options ?? []
  return {
    productId: item.product_id ?? item.productId ?? null,
    name: item.product_name ?? item.name ?? item.item_name_snapshot ?? 'Item',
    quantity: item.quantity,
    unitPriceCents: item.unit_price_cents ?? item.unitPriceCents ?? null,
    lineCents: item.total_price_cents ?? item.lineCents ?? item.line_total_cents ?? null,
    selectedOptions: item.selected_options ?? item.selectedOptions ?? [],
    optionSnapshots: Array.isArray(snapshots) ? snapshots.map((option) => {
      const unitPriceCents = option.unit_price_cents ?? option.unitPriceCents ?? null
      const quantity = option.quantity ?? item.quantity ?? 1
      const explicitTotal = option.total_price_cents ?? option.totalPriceCents ?? null
      const normalizedUnitPrice = unitPriceCents == null ? null : Number(unitPriceCents)
      const normalizedQuantity = Number(quantity)
      const derivedTotal = Number.isSafeInteger(normalizedUnitPrice)
        && Number.isSafeInteger(normalizedQuantity)
        ? normalizedUnitPrice * normalizedQuantity
        : null

      return {
        optionId: option.option_id ?? option.optionId ?? null,
        optionName: option.option_name ?? option.optionName ?? option.name ?? 'Opcional',
        unitPriceCents,
        quantity,
        totalPriceCents: explicitTotal ?? derivedTotal,
      }
    }) : [],
  }
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST')
    return sendJson(response, 405, { error: 'METHOD_NOT_ALLOWED' })
  }

  if (cleanEnv(process.env.CHECKOUT_ENABLED).toLowerCase() !== 'true') {
    return sendJson(response, 503, {
      error: 'CHECKOUT_DISABLED',
      message: 'Pedidos online estão temporariamente desativados até a loja confirmar preços, opcionais e condições operacionais.',
    })
  }

  if (!supabaseUrl || !supabaseServiceRole) {
    return sendJson(response, 503, { error: 'SUPABASE_NOT_CONFIGURED', reason: 'MISSING_ENV' })
  }

  const body = await readBody(request)
  if (body == null) {
    const [status, message] = ERRORS.INVALID_JSON
    return sendJson(response, status, { error: 'ORDER_REJECTED', message, reason: 'INVALID_JSON' })
  }

  const checked = validateOrderPayload(body)
  if (!checked.ok) {
    const [status, message] = ERRORS[checked.code] || [400, 'Pedido inválido.']
    return sendJson(response, status, {
      error: 'ORDER_REJECTED',
      message,
      reason: checked.code,
    })
  }

  let data
  let error
  try {
    const supabaseServer = createClient(supabaseUrl, supabaseServiceRole, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const result = await supabaseServer.rpc('create_order', { payload: checked.payload })
    data = result.data
    error = result.error
  } catch (caught) {
    error = caught
  }

  if (error) {
    const mapped = mapRpcError(error)
    // Registra somente a classe da falha, nunca URL, headers, payload ou chaves.
    process.stderr.write(`[orders] Supabase RPC failed ${JSON.stringify({
      reason: mapped.reason,
      pgCode: mapped.pgCode,
      errorType: error?.name || 'Error',
    })}\n`)
    return sendJson(response, mapped.status, {
      error: 'ORDER_REJECTED',
      message: mapped.message,
      reason: mapped.reason,
      pgCode: mapped.pgCode,
    })
  }

  const result = normalizeRpcResult(data)
  if (!result) {
    process.stderr.write('[orders] Supabase RPC returned an invalid response\\n')
    return sendJson(response, 502, {
      error: 'ORDER_REJECTED',
      message: 'O pedido foi processado, mas não foi possível confirmar a resposta do servidor. Consulte a loja antes de tentar novamente.',
      reason: 'INVALID_RPC_RESPONSE',
    })
  }

  const items = result.items.map(normalizeOrderItem)

  return sendJson(response, result.replay ? 200 : 201, {
    success: true,
    replay: Boolean(result?.replay),
    orderId: result.orderId,
    orderNumber: result.orderNumber,
    subtotalCents: result.subtotalCents,
    deliveryFeeCents: result.deliveryFeeCents,
    totalCents: result.totalCents,
    createdAt: result.createdAt,
    items,
  })
}
