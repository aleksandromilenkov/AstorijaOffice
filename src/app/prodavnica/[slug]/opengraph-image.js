import { ImageResponse } from 'next/og'
import OgCard from '@/components/og/OgCard'
import { OG_SIZE, ogClamp, ogFonts, ogLogo, ogPhoto } from '@/lib/og'
import { createPublicClient } from '@/lib/supabase/public'
import { effectivePrice, variantPrice } from '@/lib/pricing'
import { formatPrice } from '@/lib/formatPrice'
import { company } from '@/content'

// Share preview of a product: its main photo, name and price.
export const alt = 'Производ од печатница Асторија'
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
  const slug = decodeSlug((await params).slug)
  const [fonts, logo, { data: product }] = await Promise.all([
    ogFonts(),
    ogLogo(),
    createPublicClient()
      .from('products')
      .select('title,image_url,price,sale_price,sale_ends_at,categories(name),product_variants(price)')
      .eq('slug', slug)
      .maybeSingle(),
  ])

  let price = null
  if (product) {
    const options = product.product_variants ?? []
    price = options.length
      ? `од ${formatPrice(variantPrice(product, Math.min(...options.map((v) => v.price))))}`
      : formatPrice(effectivePrice(product))
  }

  return new ImageResponse(
    (
      <OgCard
        logo={logo}
        photo={product ? ogPhoto(product.image_url, 560, 630) : null}
        eyebrow={product?.categories?.name ?? 'Продавница'}
        title={ogClamp(product?.title ?? 'Асторија — онлајн продавница')}
        price={price}
        footer={`Печатница Асторија · ${company.city} · плаќање при достава`}
      />
    ),
    { ...size, fonts },
  )
}
