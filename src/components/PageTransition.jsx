'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'

/**
 * Soft glide-in of every page (`page-enter` in globals.css). Keyed by the
 * address, so the animation runs again on each navigation — what
 * app/template.js used to do. (A root template.js makes Next.js 16 log
 * "Each child in a list should have a unique key prop … OuterLayoutRouter"
 * in development; this does the same without it.)
 *
 * The page a visitor lands on shows at once, without the animation: fading
 * in the whole page only delays the first paint (Google measures that).
 */
export default function PageTransition({ children }) {
  const pathname = usePathname()
  const [landing] = useState(pathname)
  return (
    <div key={pathname} className={pathname === landing ? undefined : 'page-enter'}>
      {children}
    </div>
  )
}
