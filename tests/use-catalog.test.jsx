import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  getActiveCategories,
  getActiveProducts,
  getDeliveryZones,
} from '../src/services/catalog.js'
import { useCatalog } from '../src/hooks/useCatalog.js'

vi.mock('../src/services/catalog.js', () => ({
  getActiveCategories: vi.fn(),
  getActiveProducts: vi.fn(),
  getDeliveryZones: vi.fn(),
}))

describe('useCatalog', () => {
  beforeEach(() => {
    vi.useRealTimers()
    vi.spyOn(window, 'setInterval').mockReturnValue(0)
    vi.clearAllMocks()
    getActiveCategories.mockResolvedValue({ data: [], error: null })
    getActiveProducts.mockResolvedValue({ data: [], error: null })
    getDeliveryZones.mockResolvedValue({ data: [], error: null })
  })

  it('não apresenta produtos nem preços locais quando o Supabase falha', async () => {
    getActiveCategories.mockResolvedValue({
      data: null,
      error: new Error('Supabase indisponível'),
    })
    getActiveProducts.mockResolvedValue({
      data: null,
      error: new Error('Supabase indisponível'),
    })

    const { result } = renderHook(() => useCatalog())

    await waitFor(() => expect(result.current.status).toBe('unavailable'))

    expect(result.current.products).toEqual([])
    expect(result.current.remoteConfirmed).toBe(false)
    expect(result.current.products.some((product) => product.price_cents === 2990)).toBe(false)
  })

  it('usa o preço remoto e atualiza a vitrine após alteração no painel', async () => {
    getActiveCategories.mockResolvedValue({
      data: [{ id: 'cat-1', name: 'Lanches', status: 'active', display_order: 1 }],
      error: null,
    })
    getActiveProducts.mockResolvedValue({
      data: [{
        id: 'prod-1',
        name: 'Produto de teste',
        category_id: 'cat-1',
        price_cents: 1110,
        status: 'active',
        display_order: 1,
      }],
      error: null,
    })

    const { result } = renderHook(() => useCatalog())

    await waitFor(() => expect(result.current.status).toBe('ready'))
    expect(result.current.products[0].price_cents).toBe(1110)

    getActiveProducts.mockResolvedValue({
      data: [{
        id: 'prod-1',
        name: 'Produto de teste',
        category_id: 'cat-1',
        price_cents: 2220,
        status: 'active',
        display_order: 1,
      }],
      error: null,
    })

    act(() => {
      window.dispatchEvent(new Event('turquia:catalog-updated'))
    })

    await waitFor(() => expect(result.current.products[0].price_cents).toBe(2220))
  })
})
