import { useCallback, useEffect, useMemo, useState } from 'react'
import { ShieldCheck, RefreshCw, Edit2, Check, Package, DollarSign, Search, LogOut, AlertCircle, MessageSquare } from 'lucide-react'
import SectionHeading from '../components/ui/SectionHeading'
import { buildOrderWhatsAppUrl } from '../services/whatsappOrder'

const ORDER_STATUSES = [['pending', 'Pendente'], ['confirmed', 'Confirmado'], ['preparing', 'Em preparo'], ['dispatched', 'Saiu para entrega'], ['delivered', 'Entregue'], ['cancelled', 'Cancelado']]
const PRODUCT_STATUSES = [['active', 'Ativo'], ['out_of_stock', 'Esgotado'], ['hidden', 'Oculto']]

function sanitizeToken(value) {
  return typeof value === 'string' ? value.replace(/^\uFEFF/, '').trim() : ''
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
  const [data, setData] = useState({ orders: [], products: [] })
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [tab, setTab] = useState('orders')
  const [orderSearch, setOrderSearch] = useState('')
  const [orderStatus, setOrderStatus] = useState('all')
  const [productSearch, setProductSearch] = useState('')
  const [editingPriceId, setEditingPriceId] = useState(null)
  const [newPrice, setNewPrice] = useState('')

  const expireSession = useCallback(() => {
    setAuthenticated(false)
    setToken('')
    setData({ orders: [], products: [] })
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
      setData({ orders: Array.isArray(json.orders) ? json.orders : [], products: Array.isArray(json.products) ? json.products : [] })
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
      setData({ orders: Array.isArray(json.orders) ? json.orders : [], products: Array.isArray(json.products) ? json.products : [] })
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

  const orders = useMemo(() => {
    const term = orderSearch.trim().toLocaleLowerCase('pt-BR')
    return data.orders.filter(order => {
      const statusMatch = orderStatus === 'all' || order.status === orderStatus
      const searchable = [order.order_number, order.customer_name, order.customer_phone, order.delivery_address].filter(Boolean).join(' ').toLocaleLowerCase('pt-BR')
      return statusMatch && (!term || searchable.includes(term))
    })
  }, [data.orders, orderSearch, orderStatus])

  const products = useMemo(() => {
    const term = productSearch.trim().toLocaleLowerCase('pt-BR')
    return data.products.filter(product => !term || [product.name, product.category_id, product.id].filter(Boolean).join(' ').toLocaleLowerCase('pt-BR').includes(term))
  }, [data.products, productSearch])

  useEffect(() => {
    if (!authenticated) return undefined
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') loadData()
    }, 30000)
    return () => window.clearInterval(timer)
  }, [authenticated, loadData])

  if (!authenticated) {
    return <div className="mx-auto max-w-[480px] px-5 py-24 text-center">
      <ShieldCheck className="mx-auto h-12 w-12 text-primary" />
      <h1 className="mt-4 font-headline-md text-2xl font-bold text-on-surface">Painel Administrativo</h1>
      <p className="mt-2 text-sm text-on-surface-variant">Acesso restrito para gestão de pedidos e preços do cardápio.</p>
      <form onSubmit={handleLogin} className="mt-6 space-y-4">
        <input type="password" placeholder="Chave de Acesso Admin" value={token} onChange={event => setToken(event.target.value)} className="w-full rounded-lg border border-outline-variant bg-surface px-4 py-3 text-sm focus:border-primary focus:outline-none" autoComplete="current-password" aria-label="Chave de acesso administrativo" />
        {error && <p role="alert" className="text-left text-sm text-red-700">{error}</p>}
        <button type="submit" disabled={loading || !sanitizeToken(token)} className="w-full rounded-lg bg-primary py-3 font-label-bold text-on-primary hover:bg-primary-hover disabled:opacity-60">{loading ? 'Validando…' : 'Acessar Painel'}</button>
      </form>
    </div>
  }

  return <div className="mx-auto max-w-[1200px] px-5 py-12 md:px-margin-desktop md:py-16">
    <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
      <SectionHeading eyebrow="Operação e Controle" title="Painel Administrativo Turquia" description="Gestão de pedidos e catálogo. As alterações são gravadas no Supabase." />
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={loadData} disabled={loading || savingId !== null} className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface px-4 py-2.5 text-sm font-semibold text-on-surface hover:bg-surface-container disabled:opacity-60"><RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />Atualizar</button>
        <button type="button" onClick={handleLogout} className="inline-flex items-center gap-2 rounded-lg border border-outline-variant bg-surface px-4 py-2.5 text-sm font-semibold text-error hover:bg-error/10"><LogOut className="h-4 w-4" />Sair</button>
      </div>
    </div>
    {error && <div role="alert" className="mb-5 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />{error}</div>}
    {notice && <div role="status" className="mb-5 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</div>}

    <div className="mb-6 flex gap-2 border-b border-outline-variant">
      <button type="button" onClick={() => setTab('orders')} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === 'orders' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}>Pedidos ({data.orders.length})</button>
      <button type="button" onClick={() => setTab('products')} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === 'products' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}>Produtos ({data.products.length})</button>
    </div>

    {tab === 'products' ? <section className="rounded-lg border border-outline-variant bg-surface-container-low p-5 md:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="flex items-center gap-2 font-headline-sm text-lg font-bold text-on-surface"><DollarSign className="h-5 w-5 text-primary" />Catálogo e preços</h2>
        <label className="relative block w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" /><input value={productSearch} onChange={event => setProductSearch(event.target.value)} placeholder="Buscar produto ou categoria" className="w-full rounded-lg border border-outline-variant bg-surface py-2 pl-9 pr-3 text-sm" /></label>
      </div>
      <p className="mb-4 text-xs text-on-surface-variant">Preço único por produto, salvo em products.price_cents. Os valores atuais podem ser dados de teste e não representam preços comerciais aprovados.</p>
      {products.length === 0 ? <p className="py-8 text-center text-sm text-on-surface-variant">Nenhum produto encontrado.</p> : <ul className="divide-y divide-outline-variant/60">
        {products.map(product => <li key={product.id} className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center">
          <div className="min-w-0"><p className="font-bold text-on-surface">{product.name}</p><p className="text-xs uppercase text-on-surface-variant">{product.category_id} · {PRODUCT_STATUSES.find(([key]) => key === product.status)?.[1] || product.status}</p></div>
          <div className="flex flex-wrap items-center gap-2">
            {editingPriceId === product.id ? <>
              <label className="flex items-center gap-1 text-xs font-bold">R$<input type="text" inputMode="decimal" autoFocus value={newPrice} onChange={event => setNewPrice(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') savePrice(product); if (event.key === 'Escape') setEditingPriceId(null) }} className="w-24 rounded border border-outline-variant bg-surface px-2 py-1.5 text-sm" aria-label={`Novo preço de ${product.name}`} /></label>
              <button type="button" onClick={() => savePrice(product)} disabled={savingId === product.id} className="rounded p-2 text-green-700 hover:bg-green-50 disabled:opacity-50" aria-label="Salvar preço"><Check className="h-4 w-4" /></button>
              <button type="button" onClick={() => setEditingPriceId(null)} disabled={savingId === product.id} className="rounded px-2 py-1 text-xs text-on-surface-variant">Cancelar</button>
            </> : <>
              <span className="font-bold text-primary">{formatMoney(product.price_cents)}</span>
              <button type="button" onClick={() => { setEditingPriceId(product.id); setNewPrice((product.price_cents / 100).toFixed(2).replace('.', ',')); setError(''); setNotice('') }} className="rounded p-2 text-on-surface-variant hover:bg-surface-container hover:text-primary" aria-label={`Editar preço de ${product.name}`}><Edit2 className="h-4 w-4" /></button>
            </>}
            <select value={product.status} disabled={savingId === product.id} onChange={event => updateProduct(product, { status: event.target.value }, `Disponibilidade de “${product.name}” atualizada.`)} className="rounded border border-outline-variant bg-surface px-2 py-1.5 text-xs font-semibold" aria-label={`Disponibilidade de ${product.name}`}>
              {PRODUCT_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
        </li>)}
      </ul>}
    </section> : <section className="rounded-lg border border-outline-variant bg-surface-container-low p-5 md:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="flex items-center gap-2 font-headline-sm text-lg font-bold text-on-surface"><Package className="h-5 w-5 text-primary" />Pedidos recentes</h2>
        <div className="flex flex-col gap-2 sm:flex-row">
          <label className="relative block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" /><input value={orderSearch} onChange={event => setOrderSearch(event.target.value)} placeholder="Buscar pedido ou cliente" className="w-full rounded-lg border border-outline-variant bg-surface py-2 pl-9 pr-3 text-sm" /></label>
          <select value={orderStatus} onChange={event => setOrderStatus(event.target.value)} className="rounded-lg border border-outline-variant bg-surface px-3 py-2 text-sm" aria-label="Filtrar por status"><option value="all">Todos os status</option>{ORDER_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
        </div>
      </div>
      <p className="mb-4 text-xs text-on-surface-variant">Exibindo até 50 pedidos mais recentes. Atualização automática a cada 30 segundos enquanto o painel estiver visível.</p>
      {orders.length === 0 ? <p className="py-8 text-center text-sm text-on-surface-variant">Nenhum pedido corresponde ao filtro.</p> : <ul className="divide-y divide-outline-variant/60">
        {orders.map(order => <li key={order.id} className="py-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
            <div><p className="font-bold text-primary">Pedido #{order.order_number} <span className="font-normal text-on-surface-variant">· {formatDate(order.created_at)}</span></p><p className="mt-1 font-bold text-on-surface">{order.customer_name}</p><p className="text-xs text-on-surface-variant">{order.customer_phone}</p></div>
            <div className="flex flex-wrap items-center gap-2">
              {(() => {
                const whatsappUrl = buildOrderWhatsAppUrl({
                  orderNumber: order.order_number,
                  customerName: order.customer_name,
                  deliveryAddress: order.delivery_address,
                  deliveryReference: order.delivery_reference,
                  items: order.order_items,
                  paymentMethod: order.payment_method,
                  paymentChangeFor: order.payment_change_for,
                  subtotalCents: order.subtotal_cents,
                  deliveryFeeCents: order.delivery_fee_cents,
                  totalCents: order.total_cents,
                  notes: order.notes,
                })
                return whatsappUrl ? (
                  <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded bg-[#25D366] px-3 py-2 text-xs font-semibold text-white hover:bg-[#20ba59]" aria-label={`Abrir pedido ${order.order_number} no WhatsApp`}>
                    <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    WhatsApp
                  </a>
                ) : null
              })()}
              <select value={order.status} disabled={savingId === order.id} onChange={event => updateOrderStatus(order.id, event.target.value)} className="rounded border border-outline-variant bg-surface px-3 py-2 text-xs font-semibold" aria-label={`Status do pedido ${order.order_number}`}>{ORDER_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </div>
          </div>
          <div className="mt-3 grid gap-3 rounded-lg bg-surface p-3 text-xs text-on-surface-variant md:grid-cols-2">
            <div><p><strong>Endereço:</strong> {order.delivery_address || 'Não informado'}</p><p><strong>Referência:</strong> {order.delivery_reference || 'Não informada'}</p><p><strong>Pagamento:</strong> {order.payment_method || 'Não informado'}</p>{order.payment_change_for && <p><strong>Troco para:</strong> {order.payment_change_for}</p>}{order.notes && <p><strong>Observações:</strong> {order.notes}</p>}</div>
            <div><p className="font-bold text-on-surface">Total: {formatMoney(order.total_cents)}</p><p>Subtotal: {formatMoney(order.subtotal_cents)} · Entrega: {formatMoney(order.delivery_fee_cents)}</p>
              {(order.order_items || []).map(item => <div key={item.id} className="mt-2 border-t border-outline-variant/50 pt-2"><p>{item.quantity}x {item.product_name} · {formatMoney(item.total_price_cents)}</p>{(item.order_item_options || []).map(option => <p key={option.id} className="ml-3">+ {option.quantity}x {option.option_name} · {formatMoney(option.total_price_cents)}</p>)}</div>)}
            </div>
          </div>
        </li>)}
      </ul>}
    </section>}
  </div>
}
