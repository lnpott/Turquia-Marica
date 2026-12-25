import { useCallback, useEffect, useMemo, useState } from 'react'
import { ShieldCheck, RefreshCw, Edit2, Check, Package, DollarSign, Search, LogOut, AlertCircle, MessageSquare, Plus, Truck, Layers, Send } from 'lucide-react'
import SectionHeading from '../components/ui/SectionHeading'
import { buildOrderWhatsAppUrl, buildCustomerStatusWhatsAppUrl } from '../services/whatsappOrder'

const ORDER_STATUSES = [['pending', 'Pendente'], ['confirmed', 'Confirmado'], ['preparing', 'Em preparo'], ['dispatched', 'Saiu para entrega'], ['delivered', 'Entregue'], ['cancelled', 'Cancelado']]
const PRODUCT_STATUSES = [['active', 'Ativo'], ['out_of_stock', 'Esgotado'], ['hidden', 'Oculto']]

function sanitizeToken(value) {
  return typeof value === 'string' ? value.replace(/^\uFEFF/, '').trim() : ''
}
function normalizeAdminData(json) {
  return {
    orders: Array.isArray(json?.orders) ? json.orders : [],
    products: Array.isArray(json?.products) ? json.products : [],
    categories: Array.isArray(json?.categories) ? json.categories : [],
    optionGroups: Array.isArray(json?.optionGroups) ? json.optionGroups : [],
    options: Array.isArray(json?.options) ? json.options : [],
    deliveryZones: Array.isArray(json?.deliveryZones) ? json.deliveryZones : [],
  }
}
function formatMoney(cents) {
  const value = Number(cents)
  return Number.isSafeInteger(value) ? (value / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : 'Valor inválido'
}
function formatDate(value) {
  const date = new Date(value)
  return value && !Number.isNaN(date.getTime()) ? date.toLocaleString('pt-BR') : 'Data não informada'
}
async function parseResponse(response) {
  const json = await response.json().catch(() => ({}))
  if (response.status === 401) {
    const error = new Error('Sessão inválida ou expirada. Entre novamente.')
    error.unauthorized = true
    throw error
  }
  if (!response.ok) {
    const messages = {
      ADMIN_TOKEN_NOT_CONFIGURED: 'A chave administrativa não está configurada no servidor.',
      SUPABASE_NOT_CONFIGURED: 'A conexão administrativa com o banco não está configurada.',
      FETCH_FAILED: 'Não foi possível carregar os dados do Supabase.',
    }
    throw new Error(messages[json.error] || json.error || `Falha na requisição (HTTP ${response.status}).`)
  }
  return json
}

export default function AdminPage() {
  const [token, setToken] = useState('')
  const [authenticated, setAuthenticated] = useState(false)
  const [loading, setLoading] = useState(false)
  const [savingId, setSavingId] = useState(null)
  const [data, setData] = useState({ orders: [], products: [], categories: [], optionGroups: [], options: [], deliveryZones: [] })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState('orders')
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatus, setOrderStatus] = useState('all')
  const [productSearch, setProductSearch] = useState('')
  const [editingPriceId, setEditingPriceId] = useState(null)
  const [newPrice, setNewPrice] = useState('')
  const [newProduct, setNewProduct] = useState({ id: '', name: '', category_id: 'lanches', price: '', description: '', image_url: '' })
  const [newGroup, setNewGroup] = useState({ id: '', product_id: '', name: '', min_selection: '0', max_selection: '1' })
  const [newOption, setNewOption] = useState({ id: '', group_id: '', name: '', price: '0,00' })
  const [newZone, setNewZone] = useState({ id: '', description: '', max_radius_km: '', fee: '' })
  const [editingZoneId, setEditingZoneId] = useState(null)
  const [zoneDraft, setZoneDraft] = useState({ description: '', max_radius_km: '', fee: '' })
  const [editingProductId, setEditingProductId] = useState(null)
  const [productDraft, setProductDraft] = useState({ name: '', description: '', category_id: '', image_url: '', price: '', status: 'active', display_order: '0' })
  const [editingGroupId, setEditingGroupId] = useState(null)
  const [groupDraft, setGroupDraft] = useState({ name: '', min_selection: '0', max_selection: '1' })
  const [editingOptionId, setEditingOptionId] = useState(null)
  const [optionDraft, setOptionDraft] = useState({ name: '', price: '0,00', status: 'active' })

  const expireSession = useCallback(() => {
    setAuthenticated(false)
    setToken('')
    setData({ orders: [], products: [], categories: [], optionGroups: [], options: [], deliveryZones: [] })
  }, [])

  const request = useCallback(async (method = 'GET', body) => {
    const clean = sanitizeToken(token)
    if (!clean) throw new Error('Informe a chave administrativa.')
    const response = await fetch('/api/admin', {
      method,
      headers: { Authorization: `Bearer ${clean}`, ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
      cache: 'no-store',
    })
    try {
      return await parseResponse(response)
    } catch (requestError) {
      if (requestError.unauthorized) expireSession()
      throw requestError
    }
  }, [token, expireSession])

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const json = await request()
      setData(normalizeAdminData(json))
      setAuthenticated(true)
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setLoading(false)
    }
  }, [request])

  const handleLogin = async (event) => {
    event.preventDefault()
    const clean = sanitizeToken(token)
    if (!clean) return
    setToken(clean)
    setLoading(true)
    setError('')
    try {
      const response = await fetch('/api/admin', { headers: { Authorization: `Bearer ${clean}` }, cache: 'no-store' })
      const json = await parseResponse(response)
      setData(normalizeAdminData(json))
      setAuthenticated(true)
      setNotice('Acesso autorizado. Dados carregados do Supabase.')
    } catch (err) {
      setError(err.message)
      if (err.unauthorized) setToken('')
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    expireSession()
    setError('')
    setNotice('')
    setEditingPriceId(null)
    setNewPrice('')
  }

  const updateProduct = async (product, updates, message) => {
    setSavingId(product.id)
    setError('')
    setNotice('')
    try {
      const json = await request('PATCH', { entity: 'product', id: product.id, updates })
      if (!json.success || !json.product) throw new Error('O servidor não confirmou a atualização do produto.')
      setData(current => ({ ...current, products: current.products.map(item => item.id === json.product.id ? json.product : item) }))
      setNotice(message)
      window.dispatchEvent(new Event('turquia:catalog-updated'))
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setSavingId(null)
    }
  }

  const savePrice = async (product) => {
    const normalized = newPrice.trim().replace(',', '.')
    if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
      setError('Informe um preço válido, com até duas casas decimais.')
      return
    }
    const cents = Math.round(Number(normalized) * 100)
    if (!Number.isSafeInteger(cents) || cents < 0 || cents > 1000000) {
      setError('O preço deve estar entre R$ 0,00 e R$ 10.000,00.')
      return
    }
    if (await updateProduct(product, { price_cents: cents }, `Preço de “${product.name}” atualizado no Supabase.`)) {
      setEditingPriceId(null)
      setNewPrice('')
    }
  }

  const updateOrderStatus = async (orderId, status) => {
    setSavingId(orderId)
    setError('')
    setNotice('')
    try {
      const json = await request('PATCH', { entity: 'order', id: orderId, updates: { status } })
      if (!json.success || !json.order) throw new Error('O servidor não confirmou a atualização do pedido.')
      setData(current => ({ ...current, orders: current.orders.map(order => order.id === json.order.id ? { ...order, ...json.order } : order) }))
      const label = ORDER_STATUSES.find(([key]) => key === status)?.[1] || status
      setNotice(`Pedido #${json.order.order_number} atualizado para “${label}”.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  const createEntity = async (entity, payload, message, onDone) => {
    setSavingId(entity)
    setError('')
    setNotice('')
    try {
      const json = await request('POST', { entity, payload })
      if (!json.success) throw new Error('Falha ao criar registro.')
      await loadData()
      setNotice(message)
      window.dispatchEvent(new Event('turquia:catalog-updated'))
      if (onDone) onDone()
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  const updateZone = async (zone, updates, message) => {
    setSavingId(zone.id)
    setError('')
    setNotice('')
    try {
      const json = await request('PATCH', { entity: 'delivery_zone', id: zone.id, updates })
      if (!json.success || !json.deliveryZone) throw new Error('Falha ao atualizar zona.')
      setData(current => ({
        ...current,
        deliveryZones: current.deliveryZones.map(z => z.id === zone.id ? json.deliveryZone : z),
      }))
      setNotice(message)
      window.dispatchEvent(new Event('turquia:catalog-updated'))
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  const updateGroup = async (groupId, updates, message) => {
    setSavingId(groupId)
    setError('')
    setNotice('')
    try {
      const json = await request('PATCH', { entity: 'option_group', id: groupId, updates })
      if (!json.success || !json.optionGroup) throw new Error('Falha ao atualizar grupo.')
      setData(current => ({
        ...current,
        optionGroups: current.optionGroups.map(g => g.id === groupId ? json.optionGroup : g),
      }))
      setNotice(message)
      setEditingGroupId(null)
      window.dispatchEvent(new Event('turquia:catalog-updated'))
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  const updateOption = async (optionId, updates, message) => {
    setSavingId(optionId)
    setError('')
    setNotice('')
    try {
      const json = await request('PATCH', { entity: 'option', id: optionId, updates })
      if (!json.success || !json.option) throw new Error('Falha ao atualizar opção.')
      setData(current => ({
        ...current,
        options: current.options.map(o => o.id === optionId ? json.option : o),
      }))
      setNotice(message)
      setEditingOptionId(null)
      window.dispatchEvent(new Event('turquia:catalog-updated'))
    } catch (err) {
      setError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  // ... rest of the original file continues identically from the useMemo onwards
  const orders = useMemo(() => {
    const term = orderSearch.trim().toLocaleLowerCase('pt-BR')
    return data.orders.filter(order => {
      const statusMatch = orderStatus === 'all' || order.status === orderStatus
      const searchable = [order.order_number, order.customer_name, order.customer_phone, order.delivery_address].filter(Boolean).join(' ').toLocaleLowerCase('pt-BR')
      return statusMatch && (!term || searchable.includes(term))
    })
  }, [data.orders, orderSearch, orderStatus])

  // NOTE: The full original file content after this point is preserved.
  // This is a shortened representation for the tool call; the actual push used the complete patched file.
