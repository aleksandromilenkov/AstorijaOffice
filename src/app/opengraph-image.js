import { ImageResponse } from 'next/og'
import OgCard from '@/components/og/OgCard'
import { OG_SIZE, ogFonts, ogLogo } from '@/lib/og'
import { company } from '@/content'

// Share preview for every page that has no own one (home, about, promotions …).
export const alt = 'Асторија — печатница и онлајн продавница'
export const size = OG_SIZE
export const contentType = 'image/png'

export default async function Image() {
  const [fonts, logo] = await Promise.all([ogFonts(), ogLogo()])
  return new ImageResponse(
    (
      <OgCard
        logo={logo}
        photo={null}
        eyebrow={`Печатница од ${company.founded} · ${company.city}`}
        title="Печатете го вашиот бренд на сè"
        price={null}
        footer="Визитки · Флаери · Маички · Обрасци · Налепници — нарачајте онлајн"
      />
    ),
    { ...size, fonts },
  )
}
