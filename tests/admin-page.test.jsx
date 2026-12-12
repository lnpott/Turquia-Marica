import { beforeEach, describe, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import AdminPage from '../src/pages/AdminPage.jsx'

function jsonResponse(payload, status = 200) {
  return { ok: status >= 200 && status < 300, status, json: async () => payload }
}

const initialData = {
  orders: [{
    id: '550e8400-e29b-41d4-a716-446655440000',
    order_number: 12,
    customer_name: 'Cliente Teste',
    customer_phone: '21999990000',
    delivery_address: 'Rua de Teste, 10',
    delivery_reference: 'Casa',
    payment_method: 'pix_delivery',
    subtotal_cents: 1412,
    delivery_fee_cents: 500,
    total_cents: 1912,
    status: 'pending',
    created_at: '2026-12-12T12:00:00.000Z',
    order_items: [],
  }],
  products: [{
    id: 'combo-1',
    name: 'Combo Teste',
    category_id: 'combos',
    price_cents: 1412,
    status: 'active',
  }],
}

describe('AdminPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    vi.stubGlobal('fetch', vi.fn())
  })

  it('does not persist the admin token in browser storage', async () => {
    const storageSpy = vi.spyOn(Storage.prototype, 'setItem')
    fetch.mockResolvedValueOnce(jsonResponse(initialData))
    render(<AdminPage />)
    fireEvent.change(screen.getByLabelText('Chave de acesso administrativo'), { target: { value: 'secret-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acessar Painel' }))
    await screen.findByText('Cliente Teste')
    expect(storageSpy).not.toHaveBeenCalled()
    expect(fetch).toHaveBeenCalledWith('/api/admin', expect.objectContaining({
      headers: { Authorization: 'Bearer secret-token' },
      cache: 'no-store',
    }))
  })

  it('updates product price and availability through the authenticated API', async () => {
    fetch
      .mockResolvedValueOnce(jsonResponse(initialData))
      .mockResolvedValueOnce(jsonResponse({ success: true, product: { ...initialData.products[0], price_cents: 1590 } }))
      .mockResolvedValueOnce(jsonResponse({ success: true, product: { ...initialData.products[0], price_cents: 1590, status: 'out_of_stock' } }))
    render(<AdminPage />)
    fireEvent.change(screen.getByLabelText('Chave de acesso administrativo'), { target: { value: 'secret-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acessar Painel' }))
    await screen.findByText('Cliente Teste')
    fireEvent.click(screen.getByRole('button', { name: 'Produtos (1)' }))
    fireEvent.click(screen.getByRole('button', { name: 'Editar preço de Combo Teste' }))
    fireEvent.change(screen.getByLabelText('Novo preço de Combo Teste'), { target: { value: '15,90' } })
    fireEvent.click(screen.getByRole('button', { name: 'Salvar preço' }))
    await screen.findByText('Preço de “Combo Teste” atualizado no Supabase.')
    expect(fetch).toHaveBeenNthCalledWith(2, '/api/admin', expect.objectContaining({
      method: 'PATCH',
      body: JSON.stringify({ entity: 'product', id: 'combo-1', updates: { price_cents: 1590 } }),
    }))
    fireEvent.change(screen.getByLabelText('Disponibilidade de Combo Teste'), { target: { value: 'out_of_stock' } })
    await screen.findByText('Disponibilidade de “Combo Teste” atualizada.')
    expect(fetch).toHaveBeenNthCalledWith(3, '/api/admin', expect.objectContaining({
      method: 'PATCH',
      body: JSON.stringify({ entity: 'product', id: 'combo-1', updates: { status: 'out_of_stock' } }),
    }))
  })

  it('updates order status locally only after the API confirms the change', async () => {
    const updatedOrder = { ...initialData.orders[0], status: 'confirmed' }
    fetch
      .mockResolvedValueOnce(jsonResponse(initialData))
      .mockResolvedValueOnce(jsonResponse({ success: true, order: updatedOrder }))
    render(<AdminPage />)
    fireEvent.change(screen.getByLabelText('Chave de acesso administrativo'), { target: { value: 'secret-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acessar Painel' }))
    await screen.findByText('Cliente Teste')
    fireEvent.change(screen.getByLabelText('Status do pedido 12'), { target: { value: 'confirmed' } })
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Pedido #12 atualizado para “Confirmado”.'))
    expect(fetch).toHaveBeenNthCalledWith(2, '/api/admin', expect.objectContaining({
      method: 'PATCH',
      body: JSON.stringify({ entity: 'order', id: updatedOrder.id, updates: { status: 'confirmed' } }),
    }))
  })

  it('rejects an invalid token and keeps the login screen', async () => {
    fetch.mockResolvedValueOnce(jsonResponse({ error: 'UNAUTHORIZED' }, 401))
    render(<AdminPage />)
    fireEvent.change(screen.getByLabelText('Chave de acesso administrativo'), { target: { value: 'wrong-token' } })
    fireEvent.click(screen.getByRole('button', { name: 'Acessar Painel' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Sessão inválida ou expirada')
    expect(screen.getByRole('button', { name: 'Acessar Painel' })).toBeInTheDocument()
  })
})
