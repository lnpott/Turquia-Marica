const PRODUCT_ID_RE = /^[a-z0-9][a-z0-9_-]{0,79}$/i
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/**
 * Product IDs are stable text slugs in public.products.id, not UUIDs.
 * Keep the accepted format narrow and bounded before using it in a query.
 */
export function isValidProductId(id) {
  return typeof id === 'string' && PRODUCT_ID_RE.test(id)
}

/** Order IDs are UUIDs and must remain strictly validated as such. */
export function isValidOrderId(id) {
  return typeof id === 'string' && UUID_RE.test(id)
}
