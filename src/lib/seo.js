import { company, fullAddress } from '@/content'
import { latinName } from '@/lib/transliterate'
import { FREE_DELIVERY_FROM } from '@/lib/pricing'

// Absolute base for canonical, sitemap and structured-data URLs.
// NEXT_PUBLIC_SITE_ORIGIN wins (set it to the real domain, e.g. https://astorija.mk);
// otherwise Netlify's own `URL` (set automatically during builds).
export const siteOrigin = (
  process.env.NEXT_PUBLIC_SITE_ORIGIN || process.env.URL || 'http://localhost:3000'
).replace(/\/+$/, '')

export const SITE_NAME = 'Асторија'
export const SITE_NAME_LATIN = 'Astorija'

export const absoluteUrl = (path = '/') => `${siteOrigin}${path.startsWith('/') ? path : `/${path}`}`

/** The site-wide share image (app/opengraph-image.js), for pages that set their own openGraph. */
export const DEFAULT_OG_IMAGE = { url: '/opengraph-image', width: 1200, height: 630, alt: 'Асторија — печатница и онлајн продавница' }

export const productPath = (slug) => `/prodavnica/${encodeURIComponent(slug)}`
// Category landing page (app/[kategorija]): /vizitki, /nalepnici …
export const categoryPath = (slug) => `/${encodeURIComponent(slug)}`

export { latinName }

const hasCyrillic = (text = '') => /[Ѐ-ӿ]/.test(text)

/** "Фактура А5 (Faktura A5)" when the name is Cyrillic, else the name as is. */
export function withLatin(text = '') {
  return hasCyrillic(text) ? `${text} (${latinName(text)})` : text
}

// About what Google shows before it cuts the text off
const TITLE_MAX = 65
export const META_DESCRIPTION_MAX = 160

/**
 * Page <title>: "Фактура А5 (Faktura A5) — Асторија". Long names drop the shop
 * name first, then the Latin spelling, so the end isn't cut off in Google.
 */
export function pageTitle(name = '') {
  const options = [`${withLatin(name)} — ${SITE_NAME}`, withLatin(name), `${name} — ${SITE_NAME}`]
  return options.find((title) => title.length <= TITLE_MAX) ?? name
}

/** Safe JSON for a <script type="application/ld+json"> (see Next's JSON-LD guide). */
export function jsonLdHtml(data) {
  return { __html: JSON.stringify(data).replace(/</g, '\\u003c') }
}

// ---------------------------------------------------------------- structured data

const businessId = `${siteOrigin}/#business`

/** The print shop as a local business: name, address, phones, hours. */
export function businessJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': ['LocalBusiness', 'Store'],
    '@id': businessId,
    name: SITE_NAME,
    alternateName: [SITE_NAME_LATIN, 'Печатница Асторија', 'Pecatnica Astorija', 'Astorija Sveti Nikole'],
    description:
      'Печатница во Свети Николе од 2001: визитки, флаери, обрасци, работни книги, маички и брендирани производи. Pecatnica Astorija — vizitki, flaeri, obrasci, rabotni knigi.',
    url: siteOrigin,
    logo: absoluteUrl('/brand/astorija-logo.svg'),
    image: absoluteUrl('/brand/astorija-logo.svg'),
    email: company.email,
    telephone: company.phones.map((p) => p.href.replace('tel:', '')),
    foundingDate: String(company.founded),
    priceRange: 'ден',
    currenciesAccepted: 'MKD',
    paymentAccepted: 'Cash on delivery',
    address: {
      '@type': 'PostalAddress',
      streetAddress: company.address,
      addressLocality: company.city,
      postalCode: company.postalCode,
      addressCountry: 'MK',
    },
    geo: { '@type': 'GeoCoordinates', latitude: company.geo.lat, longitude: company.geo.lng },
    hasMap: company.profiles.googleMaps,
    sameAs: Object.values(company.profiles),
    areaServed: { '@type': 'Country', name: 'North Macedonia' },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '08:00',
        closes: '15:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '19:00',
        closes: '22:00',
      },
    ],
  }
}

/** The website itself, with the shop search so Google can offer a search box. */
export function websiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteOrigin}/#website`,
    name: SITE_NAME,
    alternateName: SITE_NAME_LATIN,
    url: siteOrigin,
    inLanguage: 'mk',
    publisher: { '@id': businessId },
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: `${siteOrigin}/prodavnica?q={search_term_string}` },
      'query-input': 'required name=search_term_string',
    },
  }
}

/** Product rich result: name (both alphabets), photos, price in MKD, stock. */
export function productJsonLd(product, { price, categoryName } = {}) {
  const images = (product.images?.length ? product.images : [product.image_url]).filter(
    (u) => typeof u === 'string' && u.startsWith('https://'),
  )
  const url = absoluteUrl(productPath(product.slug))
  const finalPrice = price ?? product.price
  // Approved customer reviews (product.reviews) → star rating in Google results
  const reviews = (product.reviews ?? []).filter((r) => r.rating)
  const ratingData = reviews.length
    ? {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: String(Math.round((reviews.reduce((t, r) => t + r.rating, 0) / reviews.length) * 10) / 10),
          reviewCount: String(reviews.length),
          bestRating: '5',
          worstRating: '1',
        },
        review: reviews.slice(0, 5).map((r) => ({
          '@type': 'Review',
          author: { '@type': 'Person', name: r.name },
          datePublished: String(r.created_at).slice(0, 10),
          reviewRating: { '@type': 'Rating', ratingValue: String(r.rating), bestRating: '5', worstRating: '1' },
          reviewBody: r.body,
        })),
      }
    : {}
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    '@id': `${url}#product`,
    name: product.title,
    ...(hasCyrillic(product.title) ? { alternateName: latinName(product.title) } : {}),
    description: productDescription(product, categoryName),
    ...(images.length ? { image: images } : {}),
    sku: product.slug,
    url,
    brand: { '@type': 'Brand', name: SITE_NAME },
    ...(categoryName ? { category: categoryName } : {}),
    ...(product.specs?.length
      ? { additionalProperty: product.specs.map((s) => ({ '@type': 'PropertyValue', name: 'Спецификација', value: s })) }
      : {}),
    ...ratingData,
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'MKD',
      price: String(finalPrice),
      availability: product.in_stock === false ? 'https://schema.org/OutOfStock' : 'https://schema.org/InStock',
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@id': businessId },
      shippingDetails: {
        '@type': 'OfferShippingDetails',
        shippingRate: { '@type': 'MonetaryAmount', value: String(singleDeliveryFee(product, finalPrice)), currency: 'MKD' },
        shippingDestination: { '@type': 'DefinedRegion', addressCountry: 'MK' },
      },
    },
  }
}

export function breadcrumbJsonLd(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: it.name,
      item: absoluteUrl(it.path),
    })),
  }
}

/** Delivery for one of this product: its group's fee (e.g. calendars), else free. */
function singleDeliveryFee(product, price) {
  const fee = Number(product.meta?.delivery?.fee) || 0
  return price >= FREE_DELIVERY_FROM ? 0 : fee
}

/** The product's own text, otherwise its specs; no name in front, no full stop at the end. */
function productBody(product) {
  let own = (product.description ?? '').replace(/\s+/g, ' ').trim()
  // Seeded descriptions start with "<title> — ..."; drop that so the name isn't repeated.
  if (own.startsWith(`${product.title} — `)) own = own.slice(product.title.length + 3)
  return (own || (product.specs ?? []).join(', ')).replace(/[.\s]+$/, '')
}

const deliveryText = (product) =>
  product.meta?.delivery?.fee
    ? 'Нарачајте онлајн од печатница Асторија.'
    : 'Нарачајте онлајн, бесплатна достава.'

/** Meta description (Google result): name, the start of the text, delivery — at most META_DESCRIPTION_MAX. */
export function productMetaDescription(product) {
  const latin = withLatin(product.title)
  const name = latin.length <= 70 ? latin : product.title
  const end = ` ${deliveryText(product)}`
  const body = productBody(product)
  const room = META_DESCRIPTION_MAX - name.length - end.length - 4 // " — " and the full stop
  if (!body || room < 20) return `${name}.${end}`
  if (body.length <= room) return `${name} — ${body}.${end}`
  const cut = body.slice(0, room).replace(/\s+\S*$/, '').replace(/[\s,.;:(–—-]+$/, '')
  return `${name} — ${cut}…${end}`
}

/** Full description for the structured data. */
export function productDescription(product, categoryName) {
  const body = productBody(product)
  const cat = categoryName ? ` ${categoryName}.` : ''
  return `${withLatin(product.title)}${body ? ` — ${body}` : ''}.${cat} ${deliveryText(product)}`
}

export { fullAddress }
