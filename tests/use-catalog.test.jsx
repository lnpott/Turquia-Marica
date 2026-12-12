import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { refreshCatalog, useCatalog } from '../src/hooks/useCatalog.js'

describe('useCatalog', () => {
  beforeEach(() => {
    vi.useRealTimers()
    vi.spyOn(window, 'setInterval').mockReturnValue(0)
  })

  it('não usa preços locais e recupera o catálogo quando a atualização do painel ocorre', async () => {
    const fetcher = vi.fn().mockRejectedValue(new Error('Supabase indisponível'))
    const { result } = renderHook(() => useCatalog(fetcher))

    await act(async () => {
      await refreshCatalog(fetcher)
    })
    expect(result.current.status).toBe('unavailable')
    expect(result.current.products).toEqual([])
    expect(result.current.remoteConfirmed).toBe(false)

    fetcher.mockResolvedValue({
      categories: [{ id: 'cat-1', name: 'Lanches', status: 'active', display_order: 1 }],
      products: [{
        id: 'prod-1',
        name: 'Produto de teste',
        category_id: 'cat-1',
        categoryId: 'cat-1',
        price_cents: 1110,
        status: 'active',
        display_order: 1,
      }],
      deliveryZones: [],
      error: null,
      remoteConfirmed: true,
    })

    await act(async () => {
      window.dispatchEvent(new Event('turquia:catalog-updated'))
      await refreshCatalog(fetcher)
    })
    expect(result.current.status).toBe('ready')
    expect(result.current.products[0].price_cents).toBe(1110)

    fetcher.mockResolvedValue({
      categories: [{ id: 'cat-1', name: 'Lanches', status: 'active', display_order: 1 }],
      products: [{
        id: 'prod-1',
        name: 'Produto de teste',
        category_id: 'cat-1',
        categoryId: 'cat-1',
        price_cents: 2220,
        status: 'active',
        display_order: 1,
      }],
      deliveryZones: [],
      error: null,
      provisional: false,
      remoteConfirmed: true,
    })

    await act(async () => {
      window.dispatchEvent(new Event('turquia:catalog-updated'))
      await refreshCatalog(fetcher)
    })
    expect(result.current.products[0].price_cents).toBe(2220)
  })
})
