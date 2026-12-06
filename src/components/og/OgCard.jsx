import { OG_FONT_FAMILY, OG_INK, OG_RED } from '@/lib/og'

/**
 * Layout of every share-preview image (rendered by next/og, so only inline
 * styles and flexbox). Photo on the left when there is one, text on a
 * charcoal panel on the right.
 *
 * Props: logo (data URI), photo (URL | null), eyebrow, title, price (text |
 * null), footer.
 */
export default function OgCard({ logo, photo, eyebrow, title, price, footer }) {
  const titleSize = title.length > 48 ? 50 : title.length > 28 ? 60 : 72
  return (
    <div style={{ width: '100%', height: '100%', display: 'flex', background: OG_INK, fontFamily: OG_FONT_FAMILY }}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} width={560} height={630} alt="" style={{ width: 560, height: 630, objectFit: 'cover' }} />
      ) : null}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: photo ? '56px 56px 52px' : '72px 84px 64px',
          // (next/og rejects "none" values, so these are only set when used)
          ...(photo
            ? { borderLeft: `10px solid ${OG_RED}` }
            : { backgroundImage: 'radial-gradient(circle at 85% 15%, rgba(215,31,43,0.45), rgba(215,31,43,0) 55%)' }),
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} height={photo ? 64 : 92} alt="" style={{ height: photo ? 64 : 92 }} />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {eyebrow ? (
            <div style={{ display: 'flex', color: OG_RED, fontSize: 26, fontWeight: 800, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 14 }}>
              {eyebrow}
            </div>
          ) : null}
          <div style={{ display: 'flex', color: '#fff', fontSize: photo ? titleSize : titleSize + 6, fontWeight: 800, lineHeight: 1.1 }}>{title}</div>
          {price ? (
            <div style={{ display: 'flex', marginTop: 26 }}>
              <div style={{ display: 'flex', background: OG_RED, color: '#fff', fontSize: 38, fontWeight: 800, padding: '10px 26px', borderRadius: 999 }}>
                {price}
              </div>
            </div>
          ) : null}
        </div>
        <div style={{ display: 'flex', color: 'rgba(255,255,255,0.72)', fontSize: 24, fontWeight: 600 }}>{footer}</div>
      </div>
    </div>
  )
}
