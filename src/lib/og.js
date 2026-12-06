import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * Shared pieces for the share-preview images (opengraph-image.js files):
 * the 1200×630 size, Montserrat (Cyrillic + Latin, SIL OFL, assets/fonts),
 * the white logo as a data URI, and a Cloudinary URL helper.
 */

export const OG_SIZE = { width: 1200, height: 630 }
export const OG_RED = '#d71f2b'
export const OG_INK = '#1d2024'
export const OG_FONT_FAMILY = 'Montserrat, "Montserrat Cyrillic"'

let fontsPromise = null
export function ogFonts() {
  if (!fontsPromise) {
    const f = (name) => readFile(join(process.cwd(), 'assets/fonts', name))
    fontsPromise = Promise.all([
      f('montserrat-cyrillic-600-normal.woff'),
      f('montserrat-latin-600-normal.woff'),
      f('montserrat-cyrillic-800-normal.woff'),
      f('montserrat-latin-800-normal.woff'),
    ]).then(([c6, l6, c8, l8]) => [
      // Two families: the Latin file has digits and punctuation, the Cyrillic
      // one only letters — OG_FONT_FAMILY lists Latin first, Cyrillic as fallback.
      { name: 'Montserrat', data: l6, weight: 600, style: 'normal' },
      { name: 'Montserrat', data: l8, weight: 800, style: 'normal' },
      { name: 'Montserrat Cyrillic', data: c6, weight: 600, style: 'normal' },
      { name: 'Montserrat Cyrillic', data: c8, weight: 800, style: 'normal' },
    ])
  }
  return fontsPromise
}

let logoPromise = null
/** public/brand/astorija-logo-white.svg as a data URI (white logo for dark backgrounds). */
export function ogLogo() {
  if (!logoPromise) {
    logoPromise = readFile(join(process.cwd(), 'public/brand/astorija-logo-white.svg')).then(
      (svg) => `data:image/svg+xml;base64,${svg.toString('base64')}`,
    )
  }
  return logoPromise
}

/** A Cloudinary photo cropped to w×h as JPEG (the image renderer can't read WebP/AVIF). */
export function ogPhoto(url, w, h) {
  if (typeof url !== 'string' || !url.startsWith('https://res.cloudinary.com/')) return null
  const marker = '/image/upload/'
  const at = url.indexOf(marker)
  if (at === -1) return null
  return `${url.slice(0, at + marker.length)}c_fill,g_auto,w_${w},h_${h},f_jpg,q_82/${url.slice(at + marker.length)}`
}

/** Shorten a title to fit about three lines. */
export function ogClamp(text = '', max = 70) {
  const t = String(text).trim()
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t
}
