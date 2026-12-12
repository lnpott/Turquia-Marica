import { describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import { CartProvider, useCart } from '../src/contexts/CartContext'

function CartProbe() {
  const cart = useCart()
  return <output data-testid="cart">{JSON.stringify(cart.items)}</output>
}

describe('CartContext persisted line validation', () => {
  it('discards fractional quantities and duplicated option ids from local storage', () => {
    localStorage.setItem('turquia_cart_items_v1', JSON.stringify([
      { productId: 'valid', quantity: 1, optionIds: ['a'] },
      { productId: 'fraction', quantity: 1.5, optionIds: [] },
      { productId: 'duplicate', quantity: 1, optionIds: ['a', 'a'] },
      { productId: 'duplicate-trimmed', quantity: 1, optionIds: ['a', ' a '] },
    ]))
    render(<CartProvider><CartProbe /></CartProvider>)
    expect(JSON.parse(screen.getByTestId('cart').textContent)).toEqual([
      { productId: 'valid', quantity: 1, optionIds: ['a'] },
    ])
  })
})
