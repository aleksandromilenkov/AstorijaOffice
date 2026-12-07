'use client'

import { usePathname } from 'next/navigation'

/**
 * Soft glide-in of every page (`page-enter` in globals.css). Keyed by the
 * address, so the animation runs again on each navigation — what
 * app/template.js used to do. (A root template.js makes Next.js 16 log
 * "Each child in a list should have a unique key prop … OuterLayoutRouter"
 * in development; this does the same without it.)
 */
export default function PageTransition({ children }) {
  const pathname = usePathname()
  return (
    <div key={pathname} className="page-enter">
      {children}
    </div>
  )
}
