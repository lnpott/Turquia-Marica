import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Plus, Check, X } from 'lucide-react'
import { useCart } from '../../contexts/CartContext'
import { formatCents } from '../../lib/money'

function ProductCard({ product }) {
  const { items, addItem } = useCart()
  const [justAdded, setJustAdded] = useState(false)
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [selectedOptionIds, setSelectedOptionIds] = useState([])
  const dialogRef = useRef(null)

  const optionGroups = useMemo(() => (
    (product?.product_option_groups || [])
      .map((group) => ({
        ...group,
        minSelection: Number.isSafeInteger(group.min_selection) ? group.min_selection : 0,
        maxSelection: Number.isSafeInteger(group.max_selection) ? group.max_selection : 1,
        options: (group.product_options || []).filter((option) => option.status === 'active'),
      }))
      .filter((group) => group.options.length > 0 || group.minSelection > 0)
  ), [product])

  const productId = product?.id
  const quantityInCart = useMemo(() => {
    if (!productId) return 0
    return items
      .filter((line) => line.productId === productId)
      .reduce((sum, line) => sum + line.quantity, 0)
  }, [items, productId])

  const inCart = quantityInCart > 0
  const showCheck = justAdded || inCart

  const selectedPriceCents = optionGroups.reduce((sum, group) => (
    sum + group.options
      .filter((option) => selectedOptionIds.includes(option.id))
      .reduce((groupSum, option) => groupSum + option.price_cents, 0)
  ), 0)
  const totalPriceCents = Number.isSafeInteger(product?.price_cents)
    ? product.price_cents + selectedPriceCents
    : null

  const groupStates = optionGroups.map((group) => {
    const selected = group.options.filter((option) => selectedOptionIds.includes(option.id)).length
    return {
      ...group,
      selected,
      valid: selected >= group.minSelection && selected <= group.maxSelection,
      maxReached: selected >= group.maxSelection,
    }
  })
  const canConfirmOptions = groupStates.every((group) => group.valid)
    && Number.isSafeInteger(totalPriceCents)
    && totalPriceCents >= 0

  useEffect(() => {
    if (!optionsOpen) return undefined
    const previousFocus = document.activeElement
    const focusFirst = () => dialogRef.current?.querySelector('button, input')?.focus()
    focusFirst()

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        setOptionsOpen(false)
        setSelectedOptionIds([])
        return
      }
      if (event.key !== 'Tab') return
      const focusable = Array.from(dialogRef.current?.querySelectorAll(
        'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ) || [])
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus?.()
    }
  }, [optionsOpen])

  const closeOptions = () => {
    setOptionsOpen(false)
    setSelectedOptionIds([])
  }

  const finishAddToCart = (optionIds = []) => {
    addItem(product, 1, optionIds)
    setOptionsOpen(false)
    setSelectedOptionIds([])
    setJustAdded(true)
    window.setTimeout(() => setJustAdded(false), 1200)
  }

  const handleAddToCart = (event) => {
    event.stopPropagation()
    if (optionGroups.length > 0) {
      setSelectedOptionIds([])
      setOptionsOpen(true)
      return
    }
    finishAddToCart()
  }

  const toggleOption = (group, optionId) => {
    setSelectedOptionIds((previous) => {
      if (previous.includes(optionId)) return previous.filter((id) => id !== optionId)
      const selectedInGroup = group.options.filter((option) => previous.includes(option.id)).length
      if (selectedInGroup >= group.maxSelection) return previous
      return [...previous, optionId]
    })
  }

  const ariaLabel = inCart
    ? `Adicionar mais ${product.name} à sacola (${quantityInCart} na sacola)`
    : `Adicionar ${product.name} à sacola`

  return (
    <>
      <article
        tabIndex={0}
        className="group relative aspect-[4/3] overflow-hidden rounded-sm bg-surface-container focus:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        data-in-cart={inCart ? 'true' : 'false'}
      >
        {product.image ? (
          <img
            src={product.image}
            alt={product.imageAlt ?? product.name}
            width="512"
            height="384"
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-smooth ease-smooth group-hover:scale-[1.10]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-surface-container-high text-on-surface-variant text-sm font-medium">
            Foto em breve
          </div>
        )}

        {product.isMock && (
          <span
            aria-hidden="true"
            className="absolute left-3 top-3 rounded-sm bg-primary px-2 py-1 text-[9px] font-extrabold uppercase tracking-wide text-on-primary"
          >
            TESTE
          </span>
        )}

        {inCart && (
          <span
            className="absolute left-3 top-3 z-10 rounded-full bg-green-700/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-md"
            aria-label={`${quantityInCart} na sacola`}
          >
            Na sacola · {quantityInCart}
          </span>
        )}

        <button
          type="button"
          onClick={handleAddToCart}
          aria-label={ariaLabel}
          aria-pressed={inCart}
          className={`absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center rounded-full shadow-md transition-all ${
            showCheck
              ? 'bg-green-600 text-white scale-105'
              : 'bg-primary text-on-primary hover:bg-primary-hover active:scale-95'
          } ${justAdded ? 'scale-110' : ''}`}
        >
          {showCheck ? <Check className="h-5 w-5" aria-hidden="true" /> : <Plus className="h-5 w-5" aria-hidden="true" />}
          {inCart && (
            <span className="absolute -bottom-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-secondary-container px-1 text-[10px] font-extrabold text-on-surface">
              {quantityInCart}
            </span>
          )}
        </button>

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-on-surface/95 via-on-surface/75 to-transparent px-5 pb-4 pt-12 text-on-image">
          <div className="flex items-end justify-between gap-2">
            <div>
              <h3 className="font-headline-md text-[17px] font-extrabold leading-tight text-white">
                {product.name}
              </h3>
              {product.description && (
                <p className="mt-1 line-clamp-1 text-xs text-on-surface-variant text-stone-300">
                  {product.description}
                </p>
              )}
            </div>
            <span className="shrink-0 text-base font-bold text-secondary-container">
              {product.price}
            </span>
          </div>
        </div>
      </article>

      {optionsOpen && createPortal(
        <div className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4">
          <section
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={`product-options-title-${product.id}`}
            className="max-h-[90vh] w-full max-w-[560px] overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">Personalize seu pedido</p>
                <h2 id={`product-options-title-${product.id}`} className="mt-1 text-xl font-extrabold text-stone-900">
                  {product.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={closeOptions}
                aria-label="Fechar seleção de opcionais"
                className="rounded-full p-2 text-stone-600 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {groupStates.map((group) => {
                const selectionText = group.minSelection === group.maxSelection
                  ? `Escolha ${group.minSelection}`
                  : group.minSelection === 0
                    ? `Opcional · até ${group.maxSelection}`
                    : `Escolha de ${group.minSelection} a ${group.maxSelection}`

                return (
                  <fieldset key={group.id} className="rounded-xl border border-stone-200 p-4">
                    <legend className="px-1 text-sm font-bold text-stone-900">{group.name}</legend>
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <span className="text-xs text-stone-500">{selectionText}</span>
                      <span className={`text-xs font-semibold ${group.valid ? 'text-green-700' : 'text-amber-700'}`}>
                        {group.selected} selecionado(s)
                      </span>
                    </div>

                    {group.options.length === 0 ? (
                      <p className="text-sm text-amber-800">Nenhuma opção disponível neste grupo no momento.</p>
                    ) : (
                      <div className="space-y-2">
                        {group.options.map((option) => {
                          const checked = selectedOptionIds.includes(option.id)
                          const disabled = !checked && group.maxReached
                          return (
                            <label
                              key={option.id}
                              className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg border px-3 py-3 text-sm ${
                                checked ? 'border-primary bg-primary/5' : 'border-stone-200'
                              } ${disabled ? 'cursor-not-allowed opacity-50' : ''}`}
                            >
                              <span className="flex items-center gap-3">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  disabled={disabled}
                                  onChange={() => toggleOption(group, option.id)}
                                  className="h-4 w-4 accent-current"
                                />
                                <span className="font-medium text-stone-800">{option.name}</span>
                              </span>
                              <span className="shrink-0 font-semibold text-stone-700">
                                {formatCents(option.price_cents)}
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </fieldset>
                )
              })}
            </div>

            <div className="mt-6 flex items-center justify-between gap-4 border-t border-stone-200 pt-4">
              <div>
                <p className="text-xs text-stone-500">Preço unitário com opcionais</p>
                <p className="text-lg font-extrabold text-stone-900">
                  {totalPriceCents == null ? 'Indisponível' : formatCents(totalPriceCents)}
                </p>
              </div>
              <button
                type="button"
                disabled={!canConfirmOptions}
                onClick={() => finishAddToCart(selectedOptionIds)}
                className="min-h-11 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                Adicionar à sacola
              </button>
            </div>
          </section>
        </div>
      , document.body)}
    </>
  )
}

export default ProductCard
