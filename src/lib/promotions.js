import { createPublicClient } from '@/lib/supabase/public'

/**
 * Featured promotions first (products.meta.promo_featured, a number: 1 shows
 * before 2, …), then the rest by biggest discount. The home page shows the
 * first two, so featuring a promotion puts it on the home page.
 */
function featuredRank(product) {
  const rank = Number(product.meta?.promo_featured)
  return Number.isFinite(rank) && rank > 0 ? rank : Infinity
}

/**
 * Products with an active promotion, featured ones first, then biggest discount.
 * Server-only (uses the cookie-less client so pages can be cached).
 * Returns [] on any error so a hiccup never breaks the home page.
 */
export async function getActivePromotions({ limit } = {}) {
  const nowIso = new Date().toISOString()
  const query = createPublicClient()
    .from('products')
    .select('id,title,slug,description,image_url,price,sale_price,sale_ends_at,in_stock,specs,meta,product_variants(id,price)')
    .not('sale_price', 'is', null)
    .or(`sale_ends_at.is.null,sale_ends_at.gt.${nowIso}`)
    .eq('in_stock', true)

  const { data, error } = await query
  if (error) {
    console.error('getActivePromotions failed:', error.message)
    return []
  }

  const discount = (p) => (p.price - p.sale_price) / p.price
  const sorted = (data ?? []).sort((a, b) => {
    const ra = featuredRank(a)
    const rb = featuredRank(b)
    if (ra !== rb) return ra < rb ? -1 : 1
    return discount(b) - discount(a)
  })
  return limit ? sorted.slice(0, limit) : sorted
}

/** Earliest end date among the promotions (for the headline countdown). */
export function soonestEnd(promotions) {
  const ends = promotions
    .map((p) => p.sale_ends_at)
    .filter(Boolean)
    .sort((a, b) => new Date(a) - new Date(b))
  return ends[0] ?? null
}
