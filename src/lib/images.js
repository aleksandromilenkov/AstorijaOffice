/**
 * Smaller, faster product photos from Cloudinary.
 *
 * Adds a delivery transformation to a Cloudinary URL:
 *   f_auto  → WebP/AVIF when the browser supports it
 *   q_auto  → Cloudinary picks a quality that looks the same but weighs less
 *   w_N,c_limit → at most N pixels wide (never upscaled)
 *
 *   https://res.cloudinary.com/x/image/upload/v1/astorija/a.jpg
 *   → https://res.cloudinary.com/x/image/upload/f_auto,q_auto,w_800,c_limit/v1/astorija/a.jpg
 *
 * Only for display: the stored URL in the database stays the original.
 * Other URLs (local images, placeholder, already-transformed) are returned as is.
 */
const MARKER = '/image/upload/'

export function optimizedImage(url, width) {
  if (typeof url !== 'string' || !url.startsWith('https://res.cloudinary.com/')) return url
  const at = url.indexOf(MARKER)
  if (at === -1) return url
  const after = url.slice(at + MARKER.length)
  // Already has a transformation segment (e.g. "c_fill,w_300/...")
  if (/^[a-z]{1,3}_[^/]*\//.test(after)) return url
  const t = ['f_auto', 'q_auto', ...(width ? [`w_${Math.round(width)}`, 'c_limit'] : [])].join(',')
  return `${url.slice(0, at + MARKER.length)}${t}/${after}`
}
