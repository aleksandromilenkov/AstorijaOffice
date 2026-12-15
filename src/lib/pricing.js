/**
 * Promotion pricing — mirrors the rule in the `place_order` database
 * function so the price customers see is exactly what they are charged.
 *
 * A promo is active when `sale_price` is set and `sale_ends_at` is empty or
 * still in the future.
 */
export function isOnSale(product, now = Date.now()) {
  if (product?.sale_price == null) return false
  if (!product.sale_ends_at) return true
  return new Date(product.sale_ends_at).getTime() > now
}

/** Price to charge right now (promo price while the promo is active). */
export function effectivePrice(product, now = Date.now()) {
  return isOnSale(product, now) ? product.sale_price : product.price
}

/**
 * Price of a quantity option right now. While the product's promo is active,
 * the same percentage discount applies to every option (same rounding as the
 * database).
 */
export function variantPrice(product, regularVariantPrice, now = Date.now()) {
  if (!isOnSale(product, now) || !product.price) return regularVariantPrice
  return Math.round((regularVariantPrice * product.sale_price) / product.price)
}

/** "100 парчиња" → 100 (for the per-piece price); null when no leading number. */
export function variantUnits(label) {
  const m = String(label ?? '').trim().match(/^(\d[\d\s.]*)/)
  if (!m) return null
  const n = Number(m[1].replace(/[\s.]/g, ''))
  return Number.isFinite(n) && n > 1 ? n : null
}

/**
 * Delivery for the cart — mirrors `place_order` (migration 20261201100000).
 * A product can carry a rule in products.meta.delivery:
 *   { group: 'kalendari', free_from: 10, fee: 150, label: 'календари' }
 * Lines of one group count together (units = the option's leading number ×
 * quantity, "5 календари" × 2 = 10). Below free_from the order pays the fee;
 * with several groups below their minimum, the highest fee (one delivery).
 * Cart lines carry the rule as `delivery` (set when the cart syncs prices).
 *
 * An order whose products come to FREE_DELIVERY_FROM or more always ships
 * free, whatever the groups (migration 20261215100000).
 *
 * Returns { fee, short: [{ label, missing, fee }], missingAmount } — `short`
 * lists groups still below their minimum, `missingAmount` the denars still
 * needed for free delivery by order value (both for the cart's hint).
 */
export const FREE_DELIVERY_FROM = 2000

export function deliveryFee(items) {
  const subtotal = (items ?? []).reduce((sum, it) => sum + (it?.price ?? 0) * (it?.qty ?? 1), 0)
  if (subtotal >= FREE_DELIVERY_FROM) return { fee: 0, short: [], missingAmount: 0 }

  const groups = new Map()
  for (const it of items ?? []) {
    const rule = it?.delivery
    if (!rule?.group || !Number.isInteger(rule.free_from) || !Number.isInteger(rule.fee)) continue
    const lead = String(it.variantLabel ?? '').match(/^\s*(\d{1,6})/)
    const units = Math.max(1, lead ? Number(lead[1]) : 1) * (it.qty ?? 1)
    const g = groups.get(rule.group) ?? { units: 0, rule }
    g.units += units
    groups.set(rule.group, g)
  }
  let fee = 0
  const short = []
  for (const { units, rule } of groups.values()) {
    if (units < rule.free_from) {
      fee = Math.max(fee, rule.fee)
      short.push({ label: rule.label ?? 'парчиња', missing: rule.free_from - units, fee: rule.fee })
    }
  }
  return { fee, short, missingAmount: fee > 0 ? FREE_DELIVERY_FROM - subtotal : 0 }
}

/** Sorted options of a product row that embedded `product_variants(...)`. */
export function sortedVariants(product) {
  return [...(product?.product_variants ?? [])].sort(
    (a, b) => a.sort_order - b.sort_order || a.price - b.price,
  )
}

/** Whole-number discount, e.g. 450 → 359 gives 20. */
export function discountPercent(regular, sale) {
  if (!regular || sale == null || sale >= regular) return 0
  return Math.round(((regular - sale) / regular) * 100)
}

/** Columns every storefront query needs to price a product. */
export const PRODUCT_PRICE_COLUMNS = 'price,sale_price,sale_ends_at'
