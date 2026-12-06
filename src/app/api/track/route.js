import { createPublicClient } from '@/lib/supabase/public'

/**
 * Page-view beacon for the visitor statistics (/admin/statistika).
 *
 * Called by components/Analytics.jsx on every page change. Skips bots,
 * works out the device type and country, and hands the IP + browser to the
 * database only to compute the anonymous daily visitor code — the IP is not
 * stored (see migration 20261207120000_page_views). No cookies.
 */

const BOT = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|facebookexternalhit|whatsapp|viber|telegram|curl|wget|python|node-fetch|axios/i

function deviceOf(ua) {
  if (/ipad|tablet|kindle|silk|(android(?!.*mobile))/i.test(ua)) return 'tablet'
  if (/mobi|iphone|ipod|android/i.test(ua)) return 'mobile'
  return 'desktop'
}

function referrerHost(value, ownHost) {
  try {
    const host = new URL(value).hostname.replace(/^www\./, '').toLowerCase()
    return host && host !== ownHost ? host : null
  } catch {
    return null
  }
}

export async function POST(request) {
  const ua = request.headers.get('user-agent') ?? ''
  if (!ua || BOT.test(ua)) return new Response(null, { status: 204 })

  let body = {}
  try {
    body = await request.json()
  } catch {
    return new Response(null, { status: 204 })
  }
  const path = typeof body.path === 'string' ? body.path.slice(0, 300) : ''
  if (!path.startsWith('/')) return new Response(null, { status: 204 })

  const ownHost = (request.headers.get('host') ?? '').replace(/^www\./, '').split(':')[0].toLowerCase()
  const ip =
    request.headers.get('x-nf-client-connection-ip') ??
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ??
    ''

  const { error } = await createPublicClient().rpc('track_page_view', {
    p_path: path,
    p_referrer: typeof body.referrer === 'string' ? referrerHost(body.referrer, ownHost) : null,
    p_source: typeof body.source === 'string' ? body.source.slice(0, 60) : null,
    p_device: deviceOf(ua),
    p_country: request.headers.get('x-country') ?? request.headers.get('x-nf-geo-country') ?? null,
    p_ip: ip,
    p_ua: ua,
  })
  if (error) console.error('track_page_view failed:', error.message)
  return new Response(null, { status: 204 })
}
