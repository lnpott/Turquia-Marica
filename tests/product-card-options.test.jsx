import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CartProvider, useCart } from '../src/contexts/CartContext'
import ProductCard from '../src/components/product/ProductCard'

function CartProbe() {
  const { items } = useCart()
  return <output data-testid="cart-items">{JSON.stringify(items)}</output>
}

const product = {
  id: 'lanche-opcional',
  name: 'Lanche com escolhas',
  price: 'R$ 20,00',
  price_cents: 2000,
  status: 'active',
  product_option_groups: [
    {
      id: 'bread',
      name: 'Escolha o pão',
      min_selection: 1,
      max_selection: 1,
      product_options: [
        { id: 'bread-a', name: 'Pão tradicional', price_cents: 0, status: 'active' },
        { id: 'bread-b', name: 'Pão australiano', price_cents: 200, status: 'active' },
      ],
    },
    {
      id: 'extras',
      name: 'Adicionais',
      min_selection: 0,
      max_selection: 2,
      product_options: [
        { id: 'extra-a', name: 'Bacon', price_cents: 300, status: 'active' },
        { id: 'extra-b', name: 'Queijo', price_cents: 250, status: 'active' },
        { id: 'extra-c', name: 'Molho', price_cents: 100, status: 'active' },
        { id: 'extra-hidden', name: 'Indisponível', price_cents: 100, status: 'hidden' },
      ],
    },
  ],
}

function renderCard(item = product) {
  return render(
    <CartProvider>
      <ProductCard product={item} />
      <CartProbe />
    </CartProvider>,
  )
}

describe('ProductCard option selection', () => {
  beforeEach(() => localStorage.clear())
  it('requires the minimum selection before enabling add to cart', async () => {
    const user = userEvent.setup()
    renderCard()
    await user.click(screen.getByRole('button', { name: /Adicionar Lanche com escolhas à sacola/ }))

    const dialog = screen.getByRole('dialog')
    const addButton = within(dialog).getByRole('button', { name: 'Adicionar à sacola' })
    expect(addButton).toBeDisabled()
    expect(within(dialog).getByText('Escolha 1')).toBeInTheDocument()

    await user.click(within(dialog).getByRole('checkbox', { name: /Pão tradicional/ }))
    expect(addButton).toBeEnabled()
  })

  it('enforces each group maximum and excludes hidden options', async () => {
    const user = userEvent.setup()
    renderCard()
    await user.click(screen.getByRole('button', { name: /Adicionar Lanche com escolhas à sacola/ }))
    const dialog = screen.getByRole('dialog')

    await user.click(within(dialog).getByRole('checkbox', { name: /Pão tradicional/ }))
    await user.click(within(dialog).getByRole('checkbox', { name: /Bacon/ }))
    await user.click(within(dialog).getByRole('checkbox', { name: /Queijo/ }))

    expect(within(dialog).queryByRole('checkbox', { name: /Indisponível/ })).not.toBeInTheDocument()
    expect(within(dialog).getByRole('checkbox', { name: /Molho/ })).toBeDisabled()
    expect(within(dialog).getByRole('button', { name: 'Adicionar à sacola' })).toBeEnabled()
  })

  it('adds the selected option ids to the cart and closes the dialog', async () => {
    const user = userEvent.setup()
    renderCard()
    await user.click(screen.getByRole('button', { name: /Adicionar Lanche com escolhas à sacola/ }))
    const dialog = screen.getByRole('dialog')

    await user.click(within(dialog).getByRole('checkbox', { name: /Pão australiano/ }))
    await user.click(within(dialog).getByRole('checkbox', { name: /Bacon/ }))
    expect(within(dialog).getByText('R$ 25,00')).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Adicionar à sacola' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(JSON.parse(screen.getByTestId('cart-items').textContent)).toEqual([{
      productId: 'lanche-opcional',
      quantity: 1,
      optionIds: ['bread-b', 'extra-a'],
    }])
  })

  it('allows skipping optional groups when their minimum is zero', async () => {
    const user = userEvent.setup()
    const optionalOnly = {
      ...product,
      product_option_groups: [product.product_option_groups[1]],
    }
    renderCard(optionalOnly)
    await user.click(screen.getByRole('button', { name: /Adicionar Lanche com escolhas à sacola/ }))
    const dialog = screen.getByRole('dialog')
    const addButton = within(dialog).getByRole('button', { name: 'Adicionar à sacola' })
    expect(addButton).toBeEnabled()
    await user.click(addButton)
    expect(JSON.parse(screen.getByTestId('cart-items').textContent)[0].optionIds).toEqual([])
  })
})


it('adds products without option groups immediately', async () => {
  const user = userEvent.setup()
  const plainProduct = { ...product, product_option_groups: [] }
  renderCard(plainProduct)
  await user.click(screen.getByRole('button', { name: /Adicionar Lanche com escolhas à sacola/ }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(JSON.parse(screen.getByTestId('cart-items').textContent)).toEqual([{
    productId: 'lanche-opcional',
    quantity: 1,
    optionIds: [],
  }])
})

it('closes the dialog with Escape and restores focus to the product button', async () => {
  const user = userEvent.setup()
  renderCard()
  const trigger = screen.getByRole('button', { name: /Adicionar Lanche com escolhas à sacola/ })
  await user.click(trigger)
  expect(screen.getByRole('dialog')).toBeInTheDocument()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(trigger).toHaveFocus()
})
