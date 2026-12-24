import { cache } from 'react'
import { notFound } from 'next/navigation'
import CategoryLanding from '@/components/store/CategoryLanding'
import { createPublicClient } from '@/lib/supabase/public'
import { PRODUCT_CARD_COLUMNS, toCardProduct } from '@/lib/productCards'
import { getWorks } from '@/lib/works'
import { categoryPage, categoryFaq, categoryBenefits, deliveryRules } from '@/data/categoryPages'
import {
  SITE_NAME,
  withLatin,
  pageTitle,
  META_DESCRIPTION_MAX,
  latinName,
  absoluteUrl,
  productPath,
  categoryPath,
  breadcrumbJsonLd,
  jsonLdHtml,
} from '@/lib/seo'

/**
 * Category landing pages at short addresses: /vizitki, /nalepnici,
 * /komercijalni-obrasci … One page per category in the database, so a new
 * category gets its page automatically.
 *
 * These are what Google should show for searches like "налепници" or
 * "vizitki": a heading, an introduction, every product of the category, and
 * questions and answers. The store's own filter (/prodavnica?cat=…) keeps
 * working; it points search engines here (canonical).
 *
 * Fixed routes (/about, /prodavnica, …) always win over this one; any other
 * address that isn't a category answers 404.
 */

export const revalidate = 60

const loadCategory = cache(async (slug) => {
  const supabase = createPublicClient()
  const { data: category, error } = await supabase
    .from('categories')
    .select('id,name,slug')
    .eq('slug', slug)
    .maybeSingle()
  if (error) throw new Error(error.message)
  if (!category) return null

  const [{ data: products, error: productsError }, { data: categories }] = await Promise.all([
    supabase
      .from('products')
      .select(PRODUCT_CARD_COLUMNS)
      .eq('category_id', category.id)
      .order('created_at', { ascending: false }),
    supabase.from('categories').select('name,slug').order('name', { ascending: true }),
  ])
  if (productsError) throw new Error(productsError.message)

  // Printed jobs of this category ("Наши работи"); the page works without them.
  let works = []
  try {
    works = await getWorks({ categoryId: category.id, limit: 8 })
  } catch (error) {
    console.error('Category page: works failed:', error)
  }

  return {
    category,
    products: (products ?? []).map((p) => toCardProduct(p, category.slug)),
    others: (categories ?? []).filter((c) => c.slug !== category.slug),
    works,
  }
})

function decodeSlug(raw = '') {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export async function generateStaticParams() {
  try {
    const { data } = await createPublicClient().from('categories').select('slug')
    return (data ?? []).map((c) => ({ kategorija: c.slug }))
  } catch {
    return []
  }
}

function describe(category, page, products) {
  const inStock = products.filter((p) => p.inStock)
  const from = inStock.length ? Math.min(...inStock.map((p) => p.price)) : null
  const latin = latinName(category.name)
  const rules = deliveryRules(products)
  const intro = (name) => `${name} од печатница Асторија, Свети Николе.`
  const withLatinName = latin && latin !== category.name ? `${page.h1} (${latin.toLowerCase()})` : page.h1
  const parts = [
    intro(withLatinName),
    from != null ? `Цени од ${from} ден.` : '',
    rules.length
      ? 'Бесплатна достава при поголеми количини и плаќање при достава.'
      : 'Бесплатна достава низ цела Македонија и плаќање при достава.',
  ]
  const text = parts.filter(Boolean).join(' ')
  // Long names: leave out the Latin spelling (it is in the title) so Google doesn't cut the end
  return text.length > META_DESCRIPTION_MAX ? text.replace(intro(withLatinName), intro(page.h1)) : text
}

export async function generateMetadata({ params }) {
  const slug = decodeSlug((await params).kategorija)
  let data = null
  try {
    data = await loadCategory(slug)
  } catch {
    // fall through
  }
  if (!data) return { title: `Не е пронајдено — ${SITE_NAME}` }

  const { category, products } = data
  const page = categoryPage(category.slug, category.name)
  const title = pageTitle(page.h1)
  const description = describe(category, page, products)
  const path = categoryPath(category.slug)

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: 'website',
      title: withLatin(page.h1),
      description,
      url: path,
      siteName: SITE_NAME,
      locale: 'mk_MK',
      // Image: ./opengraph-image.js (photo, heading, price)
    },
  }
}

export default async function CategoryLandingPage({ params }) {
  const slug = decodeSlug((await params).kategorija)
  let data = null
  try {
    data = await loadCategory(slug)
  } catch (error) {
    console.error('Category page: loading failed:', error)
    throw error
  }
  if (!data) notFound()

  const { category, products, others, works } = data
  const page = categoryPage(category.slug, category.name)
  const rules = deliveryRules(products)
  const allRuled = products.length > 0 && products.every((p) => p.delivery)
  const faq = categoryFaq(page, rules, allRuled)
  const benefits = categoryBenefits(rules, allRuled)
  const path = categoryPath(category.slug)

  const structuredData = [
    breadcrumbJsonLd([
      { name: SITE_NAME, path: '/' },
      { name: 'Продавница', path: '/prodavnica' },
      { name: category.name, path },
    ]),
    {
      '@context': 'https://schema.org',
      '@type': 'CollectionPage',
      name: page.h1,
      url: absoluteUrl(path),
      inLanguage: 'mk',
      mainEntity: {
        '@type': 'ItemList',
        numberOfItems: products.length,
        itemListElement: products.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          url: absoluteUrl(productPath(p.slug)),
          name: p.name,
        })),
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faq.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ]

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(structuredData)} />
      <CategoryLanding
        category={category}
        page={page}
        benefits={benefits}
        faq={faq}
        products={products}
        others={others}
        works={works}
      />
    </>
  )
}
