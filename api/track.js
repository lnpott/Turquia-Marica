import process from 'node:process'
import { createClient } from '@supabase/supabase-js'
import { cleanEnv } from './lib/cleanEnv.js'

const STATUS_FLOW = ['pending', 'confirmed', 'preparing', 'dispatched', 'delivered']
const STATUS_LABELS = {
  pending: 'Pedido recebido',
  confirmed: 'Confirmado pela loja',
  preparing: 'Em preparo',
  dispatched: 'Saiu para entrega',
  delivered: 'Entregue',
  cancelled: 'Cancelado',
}

function sendJson(response, statusCode, payload) {
  response.setHeader('Cache-Control', 'no-store')
  response.setHeader('Content-Type', 'application/json; charset=utf-8')
  return response.status(statusCode).json(payload)
}

function digitsOnly(value) {
  return String(value || '').replace(/\D/g, '')
}

function phonesMatch(stored, provided) {
  const a = digitsOnly(stored)
  const b = digitsOnly(provided)
  if (b.length < 8 || a.length < 8) return false
  return a === b || a.endsWith(b) || b.endsWith(a)
}

function buildTimeline(status, events) {
  if (status === 'cancelled') {
    const cancelledAt = events.find((e) => e.to_status === 'cancelled')
    return [{
      key: 'cancelled',
      label: STATUS_LABELS.cancelled,
      state: 'current',
      at: cancelledAt?.created_at || null,
    }]
  }

  const currentIndex = STATUS_FLOW.indexOf(status)
  return STATUS_FLOW.map((key, index) => {
    const event = events.find((e) => e.to_status === key)
    let state = 'upcoming'
    if (currentIndex >= 0) {
      if (index < currentIndex) state = 'done'
      else if (index === currentIndex) state = 'current'
    }
    return {
      key,
      label: STATUS_LABELS[key],
      state,
      at: event?.created_at || null,
    }
  })
}

export default async function handler(request, response) {
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    return sendJson(response, 405, { error: 'METHOD_NOT_ALLOWED' })
  }

  const supabaseUrl = cleanEnv(process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL)
  const serviceRole = cleanEnv(process.env.SUPABASE_SERVICE_ROLE_KEY)
  if (!supabaseUrl || !serviceRole) {
    return sendJson(response, 503, { error: 'SUPABASE_NOT_CONFIGURED' })
  }

  const query = request.query || {}
  const orderNumberRaw = Array.isArray(query.orderNumber) ? query.orderNumber[0] : query.orderNumber
  const phoneRaw = Array.isArray(query.phone) ? query.phone[0] : query.phone
  const orderNumber = Number(orderNumberRaw)
  const phone = typeof phoneRaw === 'string' ? phoneRaw.trim() : ''

  if (!Number.isSafeInteger(orderNumber) || orderNumber < 1 || digitsOnly(phone).length < 8) {
    return sendJson(response, 400, {
      error: 'INVALID_TRACK_QUERY',
      message: 'Informe o número do pedido e o telefone/WhatsApp usado no checkout (mín. 8 dígitos).',
    })
  }

  try {
    const supabase = createClient(supabaseUrl, serviceRole, {
      auth: { persistSession: false, autoRefreshToken: false },
    })

    const { data: order, error } = await supabase
      .from('orders')
      .select('id, order_number, status, created_at, updated_at, customer_phone, customer_name, delivery_fee_cents, total_cents')
      .eq('order_number', orderNumber)
      .maybeSingle()

    if (error) {
      process.stderr.write(`[track] fetch failed ${JSON.stringify({ code: error.code || null })}\n`)
      return sendJson(response, 503, { error: 'TRACK_UNAVAILABLE' })
    }

    if (!order || !phonesMatch(order.customer_phone, phone)) {
      return sendJson(response, 404, {
        error: 'ORDER_NOT_FOUND',
        message: 'Não encontramos pedido com esses dados. Confira o número e o telefone informado no checkout.',
      })
    }

    let events = []
    const { data: eventRows, error: eventError } = await supabase
      .from('order_status_events')
      .select('id, from_status, to_status, actor, created_at')
      .eq('order_id', order.id)
      .order('created_at', { ascending: true })
      .limit(50)

    if (!eventError && Array.isArray(eventRows)) {
      events = eventRows
    }

    const timeline = buildTimeline(order.status, events)

    return sendJson(response, 200, {
      success: true,
      orderNumber: order.order_number,
      status: order.status,
      statusLabel: STATUS_LABELS[order.status] || order.status,
      createdAt: order.created_at,
      updatedAt: order.updated_at,
      customerName: order.customer_name,
      totalCents: order.total_cents,
      deliveryFeeCents: order.delivery_fee_cents,
      timeline,
      trackingNote:
        order.status === 'dispatched'
          ? 'O pedido saiu para entrega. A loja confirma a chegada pelo WhatsApp quando necessário.'
          : order.status === 'delivered'
            ? 'Pedido marcado como entregue pela loja.'
            : 'A loja atualiza o status conforme o andamento. WhatsApp continua o canal de confirmação.',
    })
  } catch (caught) {
    process.stderr.write(`[track] unexpected ${JSON.stringify({ errorType: caught?.name || 'Error' })}\n`)
    return sendJson(response, 503, { error: 'TRACK_UNAVAILABLE' })
  }
}
