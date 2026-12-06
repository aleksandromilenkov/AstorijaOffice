import { ImageResponse } from 'next/og'
import OgCard from '@/components/og/OgCard'
import { OG_SIZE, ogClamp, ogFonts, ogLogo, ogPhoto } from '@/lib/og'
import { createPublicClient } from '@/lib/supabase/public'
import { categoryPage } from '@/data/categoryPages'
import { effectivePrice, variantPrice } from '@/lib/pricing'
import { formatPrice } from '@/lib/formatPrice'
import { company } from '@/content'

// Share preview of a category page: a product photo, the heading, how many
// products and the lowest price.
export const alt = 'Категорија од печатница Асторија'
export const size = OG_SIZE
export const contentType = 'image/png'

function decodeSlug(raw = '') {
  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export default async function Image({ params }) {
  const slug = decodeSlug((await params).kategorija)
  const supabase = createPublicClient()
  const [fonts, logo, { data: category }] = await Promise.all([
    ogFonts(),
    ogLogo(),
    supabase.from('categories').select('id,name,slug').eq('slug', slug).maybeSingle(),
  ])

  let products = []
  if (category) {
    const { data } = await supabase
      .from('products')
      .select('image_url,price,sale_price,sale_ends_at,in_stock,product_variants(price)')
      .eq('category_id', category.id)
      .order('created_at', { ascending: false })
    products = data ?? []
  }

  const prices = products
    .filter((p) => p.in_stock !== false)
    .map((p) => {
      const options = p.product_variants ?? []
      return options.length ? variantPrice(p, Math.min(...options.map((v) => v.price))) : effectivePrice(p)
    })
  const page = category ? categoryPage(category.slug, category.name) : null
  const photo = products.map((p) => ogPhoto(p.image_url, 560, 630)).find(Boolean) ?? null
  const count = products.length

  return new ImageResponse(
    (
      <OgCard
        logo={logo}
        photo={photo}
        eyebrow={count ? `${count} ${count === 1 ? 'производ' : 'производи'}` : 'Асторија'}
        title={ogClamp(page?.h1 ?? 'Асторија — онлајн продавница')}
        price={prices.length ? `од ${formatPrice(Math.min(...prices))}` : null}
        footer={`Печатница Асторија · ${company.city} · плаќање при достава`}
      />
    ),
    { ...size, fonts },
  )
}
