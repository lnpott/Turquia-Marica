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

  const updateOrder = async (orderId, updates, successMessage) => {
    setSavingId(orderId)
    setError('')
    setNotice('')
    try {
      const json = await request('PATCH', { entity: 'order', id: orderId, updates })
      if (!json.success || !json.order) throw new Error('O servidor não confirmou a atualização do pedido.')
      setData(current => ({ ...current, orders: current.orders.map(order => order.id === json.order.id ? { ...order, ...json.order } : order) }))
      setNotice(successMessage)
      return true
    } catch (err) {
      setError(err.message)
      return false
    } finally {
      setSavingId(null)
    }
  }

  const updateOrderStatus = async (orderId, status) => {
    const label = ORDER_STATUSES.find(([key]) => key === status)?.[1] || status
    await updateOrder(orderId, { status }, `Pedido atualizado para “${label}”.`)
  }

  const updateOrderDriver = async (orderId, driverName) => {
    const name = (driverName || '').trim()
    await updateOrder(orderId, { driver_name: name || null }, name ? `Entregador “${name}” registrado.` : 'Entregador removido.')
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
      window.dispatchEvent(new Event('turquia:catalog-updated'))
      setEditingGroupId(null)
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
      window.dispatchEvent(new Event('turquia:catalog-updated'))
      setEditingOptionId(null)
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

    <div className="mb-6 flex flex-wrap gap-2 border-b border-outline-variant">
      <button type="button" onClick={() => setTab('orders')} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === 'orders' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}>Pedidos ({data.orders.length})</button>
      <button type="button" onClick={() => setTab('products')} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === 'products' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}>Produtos ({data.products.length})</button>
      <button type="button" onClick={() => setTab('options')} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === 'options' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}>Opcionais ({data.optionGroups.length})</button>
      <button type="button" onClick={() => setTab('delivery')} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab === 'delivery' ? 'border-primary text-primary' : 'border-transparent text-on-surface-variant'}`}>Entrega ({data.deliveryZones.length})</button>
    </div>

    {tab === 'products' && <section className="rounded-lg border border-outline-variant bg-surface-container-low p-5 md:p-6">
      <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <h2 className="flex items-center gap-2 font-headline-sm text-lg font-bold text-on-surface"><DollarSign className="h-5 w-5 text-primary" />Catálogo e preços</h2>
        <label className="relative block w-full sm:max-w-xs"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-on-surface-variant" /><input value={productSearch} onChange={event => setProductSearch(event.target.value)} placeholder="Buscar produto ou categoria" className="w-full rounded-lg border border-outline-variant bg-surface py-2 pl-9 pr-3 text-sm" /></label>
      </div>
      <p className="mb-4 text-xs text-on-surface-variant">Preço único por produto, salvo em products.price_cents. Os valores atuais podem ser dados de teste e não representam preços comerciais aprovados.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const cents = Math.round(Number(newProduct.price.replace(',', '.')) * 100)
          if (!Number.isSafeInteger(cents) || cents < 0) return setError('Informe um preço válido.')
          createEntity('product', {
            id: newProduct.id,
            name: newProduct.name,
            category_id: newProduct.category_id,
            price_cents: cents,
            description: newProduct.description,
            image_url: newProduct.image_url,
          }, `Produto “${newProduct.name}” criado no Supabase.`, () => setNewProduct({ id: '', name: '', category_id: 'lanches', price: '', description: '', image_url: '' }))
        }}
        className="mb-6 grid gap-2 rounded-lg border border-outline-variant bg-surface p-4 sm:grid-cols-6"
      >
        <input required placeholder="ID (ex: x-turquia)" value={newProduct.id} onChange={e => setNewProduct(p => ({ ...p, id: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <input required placeholder="Nome do produto" value={newProduct.name} onChange={e => setNewProduct(p => ({ ...p, name: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs sm:col-span-2" />
        <select value={newProduct.category_id} onChange={e => setNewProduct(p => ({ ...p, category_id: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs">
          {(data.categories.length > 0 ? data.categories : [{ id: 'lanches', name: 'Lanches' }, { id: 'combos', name: 'Combos' }, { id: 'porcoes', name: 'Porções' }, { id: 'sobremesas', name: 'Sobremesas' }]).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <input required placeholder="Preço (ex: 29,90)" value={newProduct.price} onChange={e => setNewProduct(p => ({ ...p, price: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <button type="submit" disabled={savingId === 'product'} className="inline-flex items-center justify-center gap-1 rounded bg-primary px-3 py-2 text-xs font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"><Plus className="h-3.5 w-3.5" />Criar</button>
      </form>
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
            <button
              type="button"
              onClick={() => {
                setEditingProductId(editingProductId === product.id ? null : product.id)
                setProductDraft({
                  name: product.name || '',
                  description: product.description || '',
                  category_id: product.category_id || 'lanches',
                  image_url: product.image_url || '',
                  price: (product.price_cents / 100).toFixed(2).replace('.', ','),
                  status: product.status || 'active',
                  display_order: String(product.display_order ?? 0),
                })
              }}
              className="rounded border border-outline-variant px-2.5 py-1.5 text-xs font-semibold text-on-surface hover:bg-surface-container"
            >
              {editingProductId === product.id ? 'Fechar' : 'Editar'}
            </button>
          </div>
          {editingProductId === product.id && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                const cents = Math.round(Number(productDraft.price.replace(',', '.')) * 100)
                if (!Number.isSafeInteger(cents) || cents < 0) return setError('Preço inválido.')
                updateProduct(product, {
                  name: productDraft.name,
                  description: productDraft.description,
                  category_id: productDraft.category_id,
                  image_url: productDraft.image_url,
                  price_cents: cents,
                  status: productDraft.status,
                  display_order: Number(productDraft.display_order) || 0,
                }, `Produto “${productDraft.name}” atualizado.`).then((ok) => { if (ok) setEditingProductId(null) })
              }}
              className="mt-3 grid w-full gap-2 rounded-lg border border-outline-variant bg-surface p-3 sm:grid-cols-6"
            >
              <label className="sm:col-span-2 text-xs">
                <span className="mb-0.5 block text-on-surface-variant">Nome</span>
                <input required value={productDraft.name} onChange={e => setProductDraft(d => ({ ...d, name: e.target.value }))} placeholder="Nome" className="w-full rounded border border-outline-variant px-2 py-1.5 text-xs" />
              </label>
              <label className="text-xs">
                <span className="mb-0.5 block text-on-surface-variant">Categoria</span>
                <select value={productDraft.category_id} onChange={e => setProductDraft(d => ({ ...d, category_id: e.target.value }))} className="w-full rounded border border-outline-variant px-2 py-1.5 text-xs">
                  {(data.categories.length > 0 ? data.categories : [{ id: 'lanches', name: 'Lanches' }, { id: 'combos', name: 'Combos' }, { id: 'porcoes', name: 'Porções' }, { id: 'sobremesas', name: 'Sobremesas' }]).map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </label>
              <label className="text-xs">
                <span className="mb-0.5 block text-on-surface-variant">Preço</span>
                <input required value={productDraft.price} onChange={e => setProductDraft(d => ({ ...d, price: e.target.value }))} placeholder="Preço" className="w-full rounded border border-outline-variant px-2 py-1.5 text-xs" />
              </label>
              <label className="text-xs">
                <span className="mb-0.5 block text-on-surface-variant">Ordem</span>
                <input type="number" value={productDraft.display_order} onChange={e => setProductDraft(d => ({ ...d, display_order: e.target.value }))} placeholder="Ordem" className="w-full rounded border border-outline-variant px-2 py-1.5 text-xs" title="Ordem de exibição na vitrine (menor aparece primeiro)" />
              </label>
              <button type="submit" disabled={savingId === product.id} className="self-end rounded bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary">Salvar</button>
              <label className="sm:col-span-6 text-xs">
                <span className="mb-0.5 block text-on-surface-variant">Descrição</span>
                <input value={productDraft.description} onChange={e => setProductDraft(d => ({ ...d, description: e.target.value }))} placeholder="Descrição" className="w-full rounded border border-outline-variant px-2 py-1.5 text-xs" />
              </label>
              <div className="sm:col-span-6 flex items-center gap-3 text-xs">
                <span className="text-on-surface-variant">Imagem</span>
                {productDraft.image_url ? (
                  <img src={productDraft.image_url} alt="" className="h-12 w-12 rounded object-cover border border-outline-variant" onError={(e) => { e.currentTarget.style.display = 'none' }} />
                ) : (
                  <span className="text-on-surface-variant/70">Sem imagem</span>
                )}
                <span className="text-on-surface-variant/60">(somente visualização)</span>
              </div>
            </form>
          )}
        </li>)}
      </ul>}
    </section>}
    {tab === 'orders' && <section className="rounded-lg border border-outline-variant bg-surface-container-low p-5 md:p-6">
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
                const customerUrl = buildCustomerStatusWhatsAppUrl(order, order.status)
                return <>
                  {whatsappUrl ? (
                    <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 rounded bg-[#25D366] px-3 py-2 text-xs font-semibold text-white hover:bg-[#20ba59]" aria-label={`Abrir pedido ${order.order_number} no WhatsApp`}>
                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                      WhatsApp Loja
                    </a>
                  ) : null}
                  {customerUrl ? (
                    <a
                      href={customerUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-1.5 rounded px-3 py-2 text-xs font-semibold ${
                        order.status === 'confirmed' || order.status === 'dispatched'
                          ? 'bg-[#25D366] text-white hover:bg-[#20ba59]'
                          : 'border border-[#25D366] text-[#128C7E] hover:bg-[#25D366]/10'
                      }`}
                      aria-label={`Notificar cliente do pedido ${order.order_number} no WhatsApp`}
                      title={order.status === 'confirmed' ? 'Avisar cliente que o pedido foi confirmado' : order.status === 'dispatched' ? 'Avisar cliente que o pedido saiu' : 'Notificar cliente'}
                    >
                      <Send className="h-3.5 w-3.5" aria-hidden="true" />
                      {order.status === 'confirmed' ? 'Confirmar ao Cliente' : order.status === 'dispatched' ? 'Avisar Saída' : 'Notificar Cliente'}
                    </a>
                  ) : null}
                </>
              })()}
              <select value={order.status} disabled={savingId === order.id} onChange={event => updateOrderStatus(order.id, event.target.value)} className="rounded border border-outline-variant bg-surface px-3 py-2 text-xs font-semibold" aria-label={`Status do pedido ${order.order_number}`}>{ORDER_STATUSES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
              <input
                type="text"
                placeholder="Entregador"
                defaultValue={order.driver_name || ''}
                disabled={savingId === order.id}
                onBlur={(e) => {
                  const next = e.target.value.trim()
                  if (next !== (order.driver_name || '')) updateOrderDriver(order.id, next)
                }}
                className="w-36 rounded border border-outline-variant bg-surface px-2 py-1.5 text-xs"
                aria-label={`Entregador do pedido ${order.order_number}`}
                title="Nome do entregador. Salva ao sair do campo."
              />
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
    {tab === 'options' && <section className="rounded-lg border border-outline-variant bg-surface-container-low p-5 md:p-6 space-y-6">
      <h2 className="flex items-center gap-2 font-headline-sm text-lg font-bold text-on-surface"><Layers className="h-5 w-5 text-primary" />Grupos e opcionais</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          createEntity('option_group', {
            id: newGroup.id,
            product_id: newGroup.product_id,
            name: newGroup.name,
            min_selection: Number(newGroup.min_selection) || 0,
            max_selection: Number(newGroup.max_selection) || 1,
          }, `Grupo “${newGroup.name}” criado.`, () => setNewGroup({ id: '', product_id: '', name: '', min_selection: '0', max_selection: '1' }))
        }}
        className="grid gap-2 rounded-lg border border-outline-variant bg-surface p-4 sm:grid-cols-6"
      >
        <input required placeholder="ID grupo" value={newGroup.id} onChange={e => setNewGroup(g => ({ ...g, id: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <select required value={newGroup.product_id} onChange={e => setNewGroup(g => ({ ...g, product_id: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs sm:col-span-2">
          <option value="">Produto…</option>
          {data.products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <input required placeholder="Nome do grupo" value={newGroup.name} onChange={e => setNewGroup(g => ({ ...g, name: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <input type="number" min="0" placeholder="Mín / Máx" value={newGroup.max_selection} onChange={e => setNewGroup(g => ({ ...g, max_selection: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <button type="submit" disabled={savingId === 'option_group'} className="inline-flex items-center justify-center gap-1 rounded bg-primary px-3 py-2 text-xs font-semibold text-on-primary"><Plus className="h-3.5 w-3.5" />Criar Grupo</button>
      </form>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const cents = Math.round(Number(newOption.price.replace(',', '.')) * 100)
          if (!Number.isSafeInteger(cents) || cents < 0) return setError('Informe um preço válido.')
          createEntity('option', {
            id: newOption.id,
            group_id: newOption.group_id,
            name: newOption.name,
            price_cents: cents,
          }, `Opcional “${newOption.name}” criado.`, () => setNewOption({ id: '', group_id: '', name: '', price: '0,00' }))
        }}
        className="grid gap-2 rounded-lg border border-outline-variant bg-surface p-4 sm:grid-cols-5"
      >
        <input required placeholder="ID opção" value={newOption.id} onChange={e => setNewOption(o => ({ ...o, id: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <select required value={newOption.group_id} onChange={e => setNewOption(o => ({ ...o, group_id: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs">
          <option value="">Grupo…</option>
          {data.optionGroups.map(g => <option key={g.id} value={g.id}>{g.name} ({g.product_id})</option>)}
        </select>
        <input required placeholder="Nome da opção" value={newOption.name} onChange={e => setNewOption(o => ({ ...o, name: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <input required placeholder="Acréscimo (ex: 5,00)" value={newOption.price} onChange={e => setNewOption(o => ({ ...o, price: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <button type="submit" disabled={savingId === 'option'} className="inline-flex items-center justify-center gap-1 rounded bg-primary px-3 py-2 text-xs font-semibold text-on-primary"><Plus className="h-3.5 w-3.5" />Criar Opção</button>
      </form>
      <ul className="divide-y divide-outline-variant/60 text-sm">
        {data.optionGroups.map(g => (
          <li key={g.id} className="py-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-bold text-on-surface">{g.name} <span className="text-xs font-normal text-on-surface-variant">({g.product_id} · mín {g.min_selection} / máx {g.max_selection})</span></p>
              <button
                type="button"
                onClick={() => {
                  setEditingGroupId(editingGroupId === g.id ? null : g.id)
                  setGroupDraft({ name: g.name, min_selection: String(g.min_selection), max_selection: String(g.max_selection) })
                }}
                className="rounded border border-outline-variant px-2 py-1 text-xs font-semibold text-on-surface hover:bg-surface-container"
              >
                {editingGroupId === g.id ? 'Fechar' : 'Editar grupo'}
              </button>
            </div>
            {editingGroupId === g.id && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  updateGroup(g.id, {
                    name: groupDraft.name,
                    min_selection: Number(groupDraft.min_selection) || 0,
                    max_selection: Number(groupDraft.max_selection) || 1,
                  }, `Grupo “${groupDraft.name}” atualizado.`)
                }}
                className="mt-2 flex flex-wrap gap-2 rounded bg-surface p-2.5 border border-outline-variant"
              >
                <input required value={groupDraft.name} onChange={e => setGroupDraft(d => ({ ...d, name: e.target.value }))} placeholder="Nome" className="rounded border border-outline-variant px-2 py-1 text-xs" />
                <input type="number" min="0" value={groupDraft.min_selection} onChange={e => setGroupDraft(d => ({ ...d, min_selection: e.target.value }))} placeholder="Mín" className="w-16 rounded border border-outline-variant px-2 py-1 text-xs" />
                <input type="number" min="1" value={groupDraft.max_selection} onChange={e => setGroupDraft(d => ({ ...d, max_selection: e.target.value }))} placeholder="Máx" className="w-16 rounded border border-outline-variant px-2 py-1 text-xs" />
                <button type="submit" disabled={savingId === g.id} className="rounded bg-primary px-2.5 py-1 text-xs font-semibold text-on-primary">Salvar</button>
              </form>
            )}
            <div className="mt-2 flex flex-wrap gap-2">
              {data.options.filter(o => o.group_id === g.id).map(o => (
                <div key={o.id} className="flex items-center gap-1.5 rounded bg-surface px-2.5 py-1 text-xs border border-outline-variant">
                  {editingOptionId === o.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault()
                        const cents = Math.round(Number(optionDraft.price.replace(',', '.')) * 100)
                        if (!Number.isSafeInteger(cents) || cents < 0) return setError('Preço inválido.')
                        updateOption(o.id, { name: optionDraft.name, price_cents: cents, status: optionDraft.status }, `Opção “${optionDraft.name}” atualizada.`)
                      }}
                      className="flex flex-wrap items-center gap-1.5"
                    >
                      <input required value={optionDraft.name} onChange={e => setOptionDraft(d => ({ ...d, name: e.target.value }))} className="w-28 rounded border border-outline-variant px-1.5 py-0.5 text-xs" />
                      <input required value={optionDraft.price} onChange={e => setOptionDraft(d => ({ ...d, price: e.target.value }))} className="w-16 rounded border border-outline-variant px-1.5 py-0.5 text-xs" />
                      <select value={optionDraft.status} onChange={e => setOptionDraft(d => ({ ...d, status: e.target.value }))} className="rounded border border-outline-variant px-1 py-0.5 text-xs">
                        {PRODUCT_STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                      </select>
                      <button type="submit" className="rounded bg-primary px-2 py-0.5 text-xs font-semibold text-on-primary">OK</button>
                      <button type="button" onClick={() => setEditingOptionId(null)} className="text-on-surface-variant">×</button>
                    </form>
                  ) : (
                    <>
                      <span>{o.name} · {formatMoney(o.price_cents)} ({o.status})</span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingOptionId(o.id)
                          setOptionDraft({ name: o.name, price: (o.price_cents / 100).toFixed(2).replace('.', ','), status: o.status })
                        }}
                        className="text-primary hover:underline"
                      >
                        Editar
                      </button>
                    </>
                  )}
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </section>}
    {tab === 'delivery' && <section className="rounded-lg border border-outline-variant bg-surface-container-low p-5 md:p-6 space-y-5">
      <h2 className="flex items-center gap-2 font-headline-sm text-lg font-bold text-on-surface"><Truck className="h-5 w-5 text-primary" />Zonas de entrega</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const cents = Math.round(Number(newZone.fee.replace(',', '.')) * 100)
          const radius = Number(newZone.max_radius_km.replace(',', '.'))
          if (!Number.isSafeInteger(cents) || cents < 0 || !Number.isFinite(radius) || radius <= 0) return setError('Informe raio e taxa válidos.')
          createEntity('delivery_zone', {
            id: newZone.id,
            description: newZone.description,
            max_radius_km: radius,
            fee_cents: cents,
          }, `Zona “${newZone.id}” criada.`, () => setNewZone({ id: '', description: '', max_radius_km: '', fee: '' }))
        }}
        className="grid gap-2 rounded-lg border border-outline-variant bg-surface p-4 sm:grid-cols-5"
      >
        <input required placeholder="ID (ex: zone-4)" value={newZone.id} onChange={e => setNewZone(z => ({ ...z, id: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <input required placeholder="Descrição da zona" value={newZone.description} onChange={e => setNewZone(z => ({ ...z, description: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs sm:col-span-2" />
        <input required placeholder="Raio máx km" value={newZone.max_radius_km} onChange={e => setNewZone(z => ({ ...z, max_radius_km: e.target.value }))} className="rounded border border-outline-variant px-2.5 py-2 text-xs" />
        <div className="flex gap-2">
          <input required placeholder="Taxa (ex: 8,00)" value={newZone.fee} onChange={e => setNewZone(z => ({ ...z, fee: e.target.value }))} className="w-full rounded border border-outline-variant px-2.5 py-2 text-xs" />
          <button type="submit" disabled={savingId === 'delivery_zone'} className="inline-flex items-center justify-center rounded bg-primary px-3 py-2 text-xs font-semibold text-on-primary"><Plus className="h-3.5 w-3.5" /></button>
        </div>
      </form>
      <ul className="divide-y divide-outline-variant/60">
        {data.deliveryZones.map(zone => (
          <li key={zone.id} className="flex flex-col justify-between gap-3 py-3 sm:flex-row sm:items-center">
            <div>
              <p className="font-bold text-on-surface">{zone.description || zone.id}</p>
              <p className="text-xs text-on-surface-variant">Até {zone.max_radius_km} km · Taxa: {formatMoney(zone.fee_cents)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {editingZoneId === zone.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault()
                    const feeCents = Math.round(Number(zoneDraft.fee.replace(',', '.')) * 100)
                    const radius = Number(zoneDraft.max_radius_km.replace(',', '.'))
                    if (!Number.isSafeInteger(feeCents) || feeCents < 0 || !Number.isFinite(radius) || radius <= 0) {
                      return setError('Informe taxa e raio válidos.')
                    }
                    updateZone(zone, {
                      description: zoneDraft.description,
                      fee_cents: feeCents,
                      max_radius_km: radius,
                    }, `Zona ${zone.id} atualizada.`).then(() => setEditingZoneId(null))
                  }}
                  className="flex flex-wrap items-center gap-2"
                >
                  <input value={zoneDraft.description} onChange={e => setZoneDraft(d => ({ ...d, description: e.target.value }))} placeholder="Descrição" className="w-40 rounded border border-outline-variant px-2 py-1 text-xs" />
                  <input value={zoneDraft.max_radius_km} onChange={e => setZoneDraft(d => ({ ...d, max_radius_km: e.target.value }))} placeholder="Raio km" className="w-20 rounded border border-outline-variant px-2 py-1 text-xs" />
                  <input value={zoneDraft.fee} onChange={e => setZoneDraft(d => ({ ...d, fee: e.target.value }))} placeholder="Taxa R$" className="w-20 rounded border border-outline-variant px-2 py-1 text-xs" />
                  <button type="submit" disabled={savingId === zone.id} className="rounded bg-primary px-2.5 py-1 text-xs font-semibold text-on-primary">Salvar</button>
                  <button type="button" onClick={() => setEditingZoneId(null)} className="rounded px-2 py-1 text-xs text-on-surface-variant">Cancelar</button>
                </form>
              ) : (
                <button
                  type="button"
                  disabled={savingId === zone.id}
                  onClick={() => {
                    setEditingZoneId(zone.id)
                    setZoneDraft({
                      description: zone.description || '',
                      max_radius_km: String(zone.max_radius_km),
                      fee: (zone.fee_cents / 100).toFixed(2).replace('.', ','),
                    })
                  }}
                  className="rounded border border-outline-variant px-2.5 py-1.5 text-xs font-semibold text-on-surface hover:bg-surface-container"
                >
                  Editar
                </button>
              )}
              <button type="button" disabled={savingId === zone.id} onClick={() => updateZone(zone, { active: !zone.active }, `Zona ${zone.id} ${!zone.active ? 'ativada' : 'desativada'}.`)} className={`rounded px-3 py-1.5 text-xs font-semibold ${zone.active ? 'bg-green-100 text-green-800' : 'bg-surface-container text-on-surface-variant'}`}>
                {zone.active ? 'Ativa' : 'Inativa'}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>}
  </div>
}

