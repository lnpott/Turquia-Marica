function activeOptions(product) {
  const groups = product.product_option_groups || []
  return groups.flatMap((group) =>
    (group.product_options || [])
      .filter((option) => option.status === 'active')
      .map((option) => ({ ...option, groupId: group.id })),
  )
}

function unavailableLine(line, name = line.productId, options = []) {
  return {
    productId: line.productId,
    name,
    quantity: line.quantity,
    optionIds: Array.isArray(line.optionIds) ? line.optionIds : [],
    options,
    unitPriceCents: 0,
    lineCents: 0,
    unavailable: true,
  }
}

/**
 * Recalcula a sacola a partir do catálogo atual.
 * Linhas guardam só id, quantidade e ids de opcional. Preço do cliente é ignorado.
 * Também replica os limites de seleção do banco para evitar rejeições previsíveis no checkout.
 */
export function quoteCart(lines, products) {
  const byId = new Map((products || []).map((product) => [product.id, product]))
  const quoted = []
  const issues = []

  for (const line of lines || []) {
    const product = byId.get(line?.productId)
    if (!product || (product.status && product.status !== 'active')) {
      issues.push({ productId: line?.productId ?? null, code: 'unavailable' })
      quoted.push(unavailableLine(line || {}, 'Item indisponível'))
      continue
    }

    const quantity = line.quantity
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 20) {
      issues.push({ productId: product.id, code: 'invalid_quantity' })
      quoted.push(unavailableLine(line, product.name))
      continue
    }

    const rawOptionIds = line.optionIds ?? []
    if (!Array.isArray(rawOptionIds) || rawOptionIds.some((id) => typeof id !== 'string' || !id.trim())) {
      issues.push({ productId: product.id, code: 'invalid_options' })
      quoted.push(unavailableLine(line, product.name))
      continue
    }
    const optionIds = rawOptionIds.map((id) => id.trim())

    if (new Set(optionIds).size !== optionIds.length) {
      issues.push({ productId: product.id, code: 'duplicate_options' })
      quoted.push(unavailableLine(line, product.name))
      continue
    }

    const productPrice = product.price_cents
    if (!Number.isSafeInteger(productPrice) || productPrice < 0) {
      issues.push({ productId: product.id, code: 'invalid_price' })
      quoted.push(unavailableLine(line, product.name))
      continue
    }

    const catalogOptions = activeOptions(product)
    const options = []
    let optionCents = 0
    let optionFailed = false

    for (const optionId of optionIds) {
      const option = catalogOptions.find((entry) => entry.id === optionId)
      if (!option) {
        optionFailed = true
        issues.push({ productId: product.id, code: 'option_unavailable', optionId })
        continue
      }
      if (!Number.isSafeInteger(option.price_cents) || option.price_cents < 0) {
        optionFailed = true
        issues.push({ productId: product.id, code: 'invalid_option_price', optionId })
        continue
      }
      options.push({ id: option.id, name: option.name, priceCents: option.price_cents })
      optionCents += option.price_cents
    }

    let selectionFailed = false
    for (const group of product.product_option_groups || []) {
      const min = group.min_selection ?? 0
      const max = group.max_selection ?? 1
      const selectedCount = catalogOptions.filter(
        (option) => option.groupId === group.id && optionIds.includes(option.id),
      ).length

      if (!Number.isSafeInteger(min) || !Number.isSafeInteger(max)
        || min < 0 || max < 1 || min > max
        || selectedCount < min || selectedCount > max) {
        selectionFailed = true
        issues.push({
          productId: product.id,
          groupId: group.id,
          code: 'option_selection_limit',
          min,
          max,
          selected: selectedCount,
        })
      }
    }

    const lineCents = optionFailed || selectionFailed
      ? 0
      : (productPrice + optionCents) * quantity

    if (!Number.isSafeInteger(lineCents)) {
      issues.push({ productId: product.id, code: 'invalid_price' })
      quoted.push(unavailableLine(line, product.name, options))
      continue
    }

    quoted.push({
      productId: product.id,
      name: product.name,
      quantity,
      optionIds,
      options,
      unitPriceCents: productPrice,
      lineCents,
      unavailable: optionFailed || selectionFailed,
    })
  }

  const sellable = quoted.filter((line) => !line.unavailable)
  const subtotalCents = sellable.reduce((sum, line) => sum + line.lineCents, 0)
  const totalItems = sellable.reduce((sum, line) => sum + line.quantity, 0)

  return {
    lines: quoted,
    issues,
    subtotalCents: Number.isSafeInteger(subtotalCents) ? subtotalCents : 0,
    totalItems,
  }
}
