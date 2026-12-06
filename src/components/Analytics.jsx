'use client'

import { useEffect } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Reports page views to /api/track for the admin statistics. No cookies,
 * nothing stored in the browser except a "referrer already sent" flag for
 * this tab. Skips the admin panel and visitors who ask not to be tracked
 * (Do Not Track / Global Privacy Control).
 */
export default function Analytics() {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || pathname.startsWith('/admin')) return
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return

    // Where the visitor came from: only on the first page of the visit.
    let referrer = ''
    try {
      if (!sessionStorage.getItem('astorija.ref')) {
        referrer = document.referrer || ''
        sessionStorage.setItem('astorija.ref', '1')
      }
    } catch {
      // private mode etc. — just skip the referrer
    }
    const source = new URLSearchParams(window.location.search).get('utm_source') ?? ''

    const payload = JSON.stringify({ path: pathname, referrer, source })
    try {
      const sent = navigator.sendBeacon?.('/api/track', new Blob([payload], { type: 'application/json' }))
      if (!sent) {
        fetch('/api/track', { method: 'POST', body: payload, keepalive: true, headers: { 'Content-Type': 'application/json' } }).catch(() => {})
      }
    } catch {
      // statistics must never break the page
    }
  }, [pathname])

  return null
}
