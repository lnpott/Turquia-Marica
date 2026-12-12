import { describe, it, expect } from 'vitest'
import { quoteCart } from '../src/lib/quoteCart.js'

const products = [
  {
    id: 'lanche-1',
    name: 'X-Burguer',
    status: 'active',
    price_cents: 2500,
    product_option_groups: [
      {
        id: 'g1',
        product_options: [
          { id: 'bacon', name: 'Bacon', price_cents: 400, status: 'active' },
          { id: 'off', name: 'Fora', price_cents: 100, status: 'hidden' },
        ],
      },
    ],
  },
]

describe('quoteCart', () => {
  it('ignora preço enviado pelo cliente e soma o opcional ativo', () => {
    const quote = quoteCart(
      [{ productId: 'lanche-1', quantity: 2, optionIds: ['bacon'], unitPriceCents: 1 }],
      products,
    )
    expect(quote.issues).toEqual([])
    expect(quote.subtotalCents).toBe(5800)
    expect(quote.lines[0].unitPriceCents).toBe(2500)
  })

  it('marca item ausente e não entra no subtotal', () => {
    const quote = quoteCart([{ productId: 'sumiu', quantity: 1, optionIds: [] }], products)
    expect(quote.issues[0].code).toBe('unavailable')
    expect(quote.subtotalCents).toBe(0)
  })

  it('recusa opcional que não está ativo no produto', () => {
    const quote = quoteCart([{ productId: 'lanche-1', quantity: 1, optionIds: ['off'] }], products)
    expect(quote.issues[0].code).toBe('option_unavailable')
    expect(quote.subtotalCents).toBe(0)
  })
})


describe('quoteCart option and quantity constraints', () => {
  const groupedProduct = {
    id: 'lanche-grupo',
    name: 'Lanche com escolhas',
    status: 'active',
    price_cents: 2000,
    product_option_groups: [
      {
        id: 'bread',
        min_selection: 1,
        max_selection: 1,
        product_options: [
          { id: 'bread-a', name: 'Pão A', price_cents: 0, status: 'active' },
          { id: 'bread-b', name: 'Pão B', price_cents: 100, status: 'active' },
        ],
      },
      {
        id: 'extras',
        min_selection: 0,
        max_selection: 2,
        product_options: [
          { id: 'extra-a', name: 'Extra A', price_cents: 250, status: 'active' },
          { id: 'extra-b', name: 'Extra B', price_cents: 300, status: 'active' },
          { id: 'extra-c', name: 'Extra C', price_cents: 350, status: 'active' },
        ],
      },
    ],
  }

  it('blocks a required group when no option is selected', () => {
    const quote = quoteCart([{ productId: 'lanche-grupo', quantity: 1, optionIds: [] }], [groupedProduct])
    expect(quote.issues).toContainEqual(expect.objectContaining({
      code: 'option_selection_limit',
      groupId: 'bread',
      min: 1,
      selected: 0,
    }))
    expect(quote.lines[0].unavailable).toBe(true)
    expect(quote.subtotalCents).toBe(0)
  })

  it('blocks a group when the maximum selection count is exceeded', () => {
    const quote = quoteCart([{
      productId: 'lanche-grupo',
      quantity: 1,
      optionIds: ['bread-a', 'extra-a', 'extra-b', 'extra-c'],
    }], [groupedProduct])
    expect(quote.issues).toContainEqual(expect.objectContaining({
      code: 'option_selection_limit',
      groupId: 'extras',
      max: 2,
      selected: 3,
    }))
    expect(quote.lines[0].unavailable).toBe(true)
  })

  it('blocks duplicate option identifiers instead of double charging', () => {
    const quote = quoteCart([{
      productId: 'lanche-grupo',
      quantity: 1,
      optionIds: ['bread-a', 'extra-a', 'extra-a'],
    }], [groupedProduct])
    expect(quote.issues[0].code).toBe('duplicate_options')
    expect(quote.lines[0].unavailable).toBe(true)
  })

  it('rejects fractional and out-of-range quantities', () => {
    for (const quantity of [1.5, 0, 21, Number.NaN]) {
      const quote = quoteCart([{ productId: 'lanche-grupo', quantity, optionIds: ['bread-a'] }], [groupedProduct])
      expect(quote.issues[0].code).toBe('invalid_quantity')
      expect(quote.lines[0].unavailable).toBe(true)
    }
  })

  it('keeps the valid group selection and computes the current catalog total', () => {
    const quote = quoteCart([{
      productId: 'lanche-grupo',
      quantity: 2,
      optionIds: ['bread-b', 'extra-a'],
    }], [groupedProduct])
    expect(quote.issues).toEqual([])
    expect(quote.subtotalCents).toBe(4700)
  })
})


it('normalizes whitespace before detecting duplicate option identifiers', () => {
  const product = {
    id: 'lanche-normalization',
    name: 'Lanche',
    status: 'active',
    price_cents: 2000,
    product_option_groups: [{
      id: 'bread',
      min_selection: 1,
      max_selection: 1,
      product_options: [
        { id: 'bread-a', name: 'Pão A', price_cents: 0, status: 'active' },
      ],
    }],
  }
  const quote = quoteCart([{
    productId: 'lanche-normalization',
    quantity: 1,
    optionIds: ['bread-a', ' bread-a '],
  }], [product])
  expect(quote.issues[0].code).toBe('duplicate_options')
  expect(quote.lines[0].unavailable).toBe(true)
})
