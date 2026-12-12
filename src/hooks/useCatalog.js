import { useEffect, useSyncExternalStore } from 'react'
import { getActiveCategories, getActiveProducts, getDeliveryZones } from '../services/catalog'
import { formatCents } from '../lib/money'
import { categories as localCategories, products as localProducts } from '../data/menu'

const REMOTE_TIMEOUT_MS = 2500
const CATALOG_REFRESH_MS = 15000

/** Fotos locais são apenas apresentação; nomes e preços vêm do Supabase. */
const localImageById = Object.fromEntries(
  localProducts
    .filter((product) => product.id && product.image)
    .map((product) => [
      product.id,
      { image: product.image, imageAlt: product.imageAlt || product.name },
    ]),
)

const localCategoryImageById = Object.fromEntries(
  localCategories
    .filter((category) => category.id && (category.image || category.fallbackImage))
    .map((category) => [
      category.id,
      {
        image: category.image || category.fallbackImage || null,
        fallbackImage: category.fallbackImage || null,
        imageAlt: category.imageAlt || category.name,
      },
    ]),
)

function mapRemoteProduct(product) {
  const local = localImageById[product.id]
  return {
    ...product,
    categoryId: product.category_id,
    price: formatCents(product.price_cents),
    image: product.image_url || local?.image || null,
    imageAlt: product.image_alt || local?.imageAlt || product.name,
  }
}

function mapRemoteCategory(category) {
  const local = localCategoryImageById[category.id]
  return {
    ...category,
    image: category.image_url || local?.image || null,
    fallbackImage: local?.fallbackImage || null,
    imageAlt: category.image_alt || local?.imageAlt || category.name,
  }
}

function withTimeout(promise, ms) {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve({ timedOut: true }), ms)
    promise
      .then((value) => {
        clearTimeout(timer)
        resolve({ timedOut: false, value })
      })
      .catch((error) => {
        clearTimeout(timer)
        resolve({ timedOut: false, error })
      })
  })
}

/** Estado único compartilhado por vitrine, sacola e checkout. */
let catalogState = {
  categories: [],
  products: [],
  deliveryZones: [],
  loading: true,
  refreshing: false,
  error: null,
  provisional: false,
  status: 'loading',
  remoteConfirmed: false,
}
const listeners = new Set()
let loadPromise = null
let backgroundRefresh = null
let syncStarted = false

function emit() {
  listeners.forEach((listener) => listener())
}

function setCatalogState(patch) {
  catalogState = { ...catalogState, ...patch }
  emit()
}

async function fetchRemoteCatalog() {
  const [catRes, prodRes, zonesRes] = await Promise.all([
    getActiveCategories(),
    getActiveProducts(),
    getDeliveryZones(),
  ])

  const failure = catRes.error || prodRes.error
  if (failure) throw failure

  return {
    categories: (catRes.data || []).map(mapRemoteCategory),
    products: (prodRes.data || []).map(mapRemoteProduct),
    deliveryZones: zonesRes.error ? [] : (zonesRes.data || []),
    error: zonesRes.error || null,
    provisional: false,
    remoteConfirmed: true,
  }
}

function applyRemoteCatalog(remote) {
  setCatalogState({
    ...remote,
    loading: false,
    refreshing: false,
    status: 'ready',
  })
}

function markCatalogUnavailable(error) {
  setCatalogState({
    categories: [],
    products: [],
    deliveryZones: [],
    loading: false,
    refreshing: false,
    error: error || new Error('Catálogo remoto indisponível'),
    provisional: false,
    remoteConfirmed: false,
    status: 'unavailable',
  })
}

/** Atualiza sem permitir que chamadas concorrentes disputem o estado global. */
export function refreshCatalog() {
  if (loadPromise) return loadPromise
  if (backgroundRefresh) return backgroundRefresh

  setCatalogState({
    loading: catalogState.status === 'loading',
    refreshing: true,
    error: null,
  })

  loadPromise = (async () => {
    const result = await withTimeout(fetchRemoteCatalog(), REMOTE_TIMEOUT_MS)

    if (result.timedOut) {
      markCatalogUnavailable(new Error('Tempo esgotado ao consultar o catálogo remoto.'))
      backgroundRefresh = fetchRemoteCatalog()
        .then(applyRemoteCatalog)
        .catch(markCatalogUnavailable)
        .finally(() => {
          backgroundRefresh = null
        })
      return catalogState
    }

    if (result.error) {
      markCatalogUnavailable(result.error)
      return catalogState
    }

    applyRemoteCatalog(result.value)
    return catalogState
  })().finally(() => {
    loadPromise = null
  })

  return loadPromise
}

function startCatalogSync() {
  if (syncStarted || typeof window === 'undefined') return
  syncStarted = true

  window.setInterval(() => {
    if (document.visibilityState === 'visible') refreshCatalog()
  }, CATALOG_REFRESH_MS)

  window.addEventListener('focus', refreshCatalog)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') refreshCatalog()
  })
  window.addEventListener('turquia:catalog-updated', refreshCatalog)
}

function subscribe(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function getSnapshot() {
  return catalogState
}

/**
 * O Supabase é a única fonte de produtos e preços.
 * Imagens locais podem completar a apresentação, nunca substituir dados comerciais.
 * Atualiza a cada 15s, ao voltar para a aba e após uma gravação no painel.
 */
export function useCatalog() {
  const state = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  useEffect(() => {
    startCatalogSync()
    refreshCatalog()
  }, [])

  return state
}
