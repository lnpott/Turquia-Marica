import { describe, expect, it } from 'vitest'
import { isValidOrderId, isValidProductId } from '../api/lib/adminValidation.js'

describe('isValidProductId', () => {
  it.each(['baca', 'combo-1', 'tabua', 'x-turquia', 'porcao-3'])(
    'accepts real catalog ID %s',
    (id) => expect(isValidProductId(id)).toBe(true),
  )

  it.each(['', ' combo-1', 'combo-1 ', '../products', 'id with spaces', 'a'.repeat(81), null, 123])(
    'rejects invalid product ID %s',
    (id) => expect(isValidProductId(id)).toBe(false),
  )
})

describe('isValidOrderId', () => {
  it('accepts a UUID order ID', () => {
    expect(isValidOrderId('550e8400-e29b-41d4-a716-446655440000')).toBe(true)
  })

  it.each(['combo-1', '550e8400-e29b-01d4-a716-446655440000', '', null, 123])(
    'rejects non-UUID order ID %s',
    (id) => expect(isValidOrderId(id)).toBe(false),
  )
})
