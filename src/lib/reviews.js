import { createPublicClient } from '@/lib/supabase/public'

/** Columns of an approved review that the site shows. */
export const REVIEW_COLUMNS = 'id,created_at,product_id,name,city,rating,body,verified'

/**
 * Latest approved reviews for the home page, plus the shop-wide rating
 * (all approved reviews). Never throws: on an error the section is hidden.
 */
export async function getShopReviews(limit = 6) {
  try {
    const supabase = createPublicClient()
    const [{ data: latest, error }, { data: ratings }] = await Promise.all([
      supabase.from('reviews').select(REVIEW_COLUMNS).order('created_at', { ascending: false }).limit(limit),
      supabase.from('reviews').select('rating'),
    ])
    if (error) throw error
    const all = ratings ?? []
    const average = all.length ? Math.round((all.reduce((s, r) => s + r.rating, 0) / all.length) * 10) / 10 : null
    return { reviews: latest ?? [], count: all.length, average }
  } catch (error) {
    console.error('Home reviews: loading failed:', error)
    return { reviews: [], count: 0, average: null }
  }
}
