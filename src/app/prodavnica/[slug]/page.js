import { Suspense, cache } from 'react'
import { notFound, permanentRedirect } from 'next/navigation'
import { latinSlug } from '@/lib/transliterate'
import ProductDetailClient from '@/components/store/ProductDetailClient'
import { createClient } from '@/lib/supabase/server'
import { effectivePrice } from '@/lib/pricing'
import { createPublicClient } from '@/lib/supabase/public'
import { PRODUCT_CARD_COLUMNS, toCardProduct } from '@/lib/productCards'
import {
  SITE_NAME,
  withLatin,
  productDescription,
  productPath,
  categoryPath,
  productJsonLd,
  breadcrumbJsonLd,
  jsonLdHtml,
} from '@/lib/seo'

export async function generateMetadata({ params }) {
  const slug = decodeSlug((await params).slug)
  let product = null
  try {
    product = await fetchProductBySlug(slug)
  } catch {
    // fall through to the generic title
  }
  if (!product) {
    // The page answers 404 (app/not-found.js)
    return { title: 'Страницата не е пронајдена — Асторија', robots: { index: false, follow: true } }
  }

  const categoryName = product.categories?.name
  const description = productDescription(product, categoryName)
  const path = productPath(product.slug)

  return {
    // "Фактура А5 (Faktura A5) — Асторија": found whether people search in Cyrillic or Latin
    title: `${withLatin(product.title)} — ${SITE_NAME}`,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      title: withLatin(product.title),
      description,
      url: path,
      siteName: SITE_NAME,
      locale: 'mk_MK',
      // Image: ./opengraph-image.js (photo, name, price)
    },
  }
}

// Cyrillic slugs arrive URL-encoded ("%D0%BC..."); the database stores them decoded.
function decodeSlug(raw = '') {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

// cache(): generateMetadata and the page share one database query per request.
const fetchProductBySlug = cache(async (slug) => {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('products')
    .select('id,title,slug,description,image_url,images,price,sale_price,sale_ends_at,category_id,in_stock,created_at,specs,meta,categories(name,slug),product_variants(id,label,price,sort_order),reviews(id,created_at,name,city,rating,body,verified,status)')
    .eq('slug', slug)
    // Only approved reviews (an admin who is logged in could otherwise see pending ones)
    .eq('reviews.status', 'approved')
    .order('created_at', { referencedTable: 'reviews', ascending: false })
    .maybeSingle()

  if (error) {
    throw new Error(error.message)
  }
  return data
})

/**
 * "Слични производи": up to 4 others from the same category (in stock
 * first), topped up with the newest products from other categories.
 * Never throws — the product page works without them.
 */
async function fetchRelated(product) {
  try {
    const supabase = createPublicClient()
    const select = `${PRODUCT_CARD_COLUMNS},categories(slug)`
    const same = product.category_id
      ? (
          await supabase
            .from('products')
            .select(select)
            .eq('category_id', product.category_id)
            .neq('id', product.id)
            .order('in_stock', { ascending: false })
            .order('created_at', { ascending: false })
            .limit(4)
        ).data ?? []
      : []
    let rows = same
    if (rows.length < 4) {
      const { data: more } = await supabase
        .from('products')
        .select(select)
        .neq('id', product.id)
        .eq('in_stock', true)
        .order('created_at', { ascending: false })
        .limit(8)
      const seen = new Set(rows.map((r) => r.id))
      rows = [...rows, ...(more ?? []).filter((r) => !seen.has(r.id))].slice(0, 4)
    }
    return rows.map((r) => toCardProduct(r, r.categories?.slug ?? 'all'))
  } catch (error) {
    console.error('Related products failed:', error)
    return []
  }
}

export default async function ProductDetailPage({ params }) {
  const slug = decodeSlug((await params).slug)

  let product = null
  let loadError = null
  try {
    product = await fetchProductBySlug(slug)
  } catch (error) {
    console.error('Product page: loading failed:', error)
    loadError = 'Моментално не можеме да го вчитаме производот. Обидете се повторно за неколку минути.'
  }

  // Old Cyrillic address (/prodavnica/фактура-а5) → the Latin one (/prodavnica/faktura-a5),
  // with a permanent 308 so shared links keep working and Google moves to the new URL.
  if (!product && !loadError && /[Ѐ-ӿ]/.test(slug)) {
    const latin = latinSlug(slug)
    let moved = null
    try {
      moved = latin && latin !== slug ? await fetchProductBySlug(latin) : null
    } catch {
      // treat as not found
    }
    if (moved) permanentRedirect(productPath(moved.slug))
  }

  // A database error is not "product does not exist": show the error, not 404.
  if (!product && !loadError) {
    notFound()
  }

  const related = product ? await fetchRelated(product) : []

  let structuredData = null
  if (product) {
    const variants = product.product_variants ?? []
    const price = variants.length ? Math.min(...variants.map((v) => v.price)) : effectivePrice(product)
    const category = product.categories
    structuredData = [
      productJsonLd(product, { price, categoryName: category?.name }),
      breadcrumbJsonLd([
        { name: SITE_NAME, path: '/' },
        { name: 'Продавница', path: '/prodavnica' },
        ...(category?.slug ? [{ name: category.name, path: categoryPath(category.slug) }] : []),
        { name: product.title, path: productPath(product.slug) },
      ]),
    ]
  }

  return (
    <>
      {structuredData ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(structuredData)} />
      ) : null}
      <Suspense fallback={null}>
        <ProductDetailClient product={product} related={related} loadError={loadError} />
      </Suspense>
    </>
  )
}
