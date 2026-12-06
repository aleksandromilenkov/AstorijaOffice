import { createPublicClient } from '@/lib/supabase/public'

const WORK_COLUMNS = 'id,title,description,images,sort_order,created_at,categories(name,slug)'

/** Published works, newest first within the admin's order. `categoryId` to filter. */
export async function getWorks({ categoryId = null, limit = null } = {}) {
  let query = createPublicClient()
    .from('works')
    .select(WORK_COLUMNS)
    .eq('published', true)
    .order('sort_order', { ascending: true })
    .order('created_at', { ascending: false })
  if (categoryId) query = query.eq('category_id', categoryId)
  if (limit) query = query.limit(limit)
  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data ?? []).map((w) => ({
    id: w.id,
    title: w.title,
    description: w.description,
    images: (w.images ?? []).filter(Boolean),
    category: w.categories ? { name: w.categories.name, slug: w.categories.slug } : null,
  }))
}
