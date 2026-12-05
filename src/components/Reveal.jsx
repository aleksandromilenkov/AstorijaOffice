'use client'

import { useEffect, useRef } from 'react'
import Box from '@mui/material/Box'

/**
 * Fades its content in (and slides it up by `y` px) the first time it scrolls
 * into view. Pure CSS transition (.reveal in globals.css) — replaces
 * framer-motion's whileInView, so the home page ships less JavaScript.
 *
 * Any Box prop works (`component`, `sx`, `onClick` …). `delay` in ms.
 * The class is added straight on the element, so showing it causes no
 * re-render. With "reduce motion" the content is simply there.
 */
export default function Reveal({ delay = 0, y = 16, className = '', style, children, ...rest }) {
  const ref = useRef(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return undefined
    if (typeof IntersectionObserver === 'undefined') {
      el.classList.add('is-shown')
      return undefined
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.classList.add('is-shown')
          observer.disconnect()
        }
      },
      { rootMargin: '0px 0px -5% 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <Box
      ref={ref}
      className={`reveal ${className}`.trim()}
      style={{ '--d': `${delay}ms`, '--ry': `${y}px`, ...style }}
      {...rest}
    >
      {children}
    </Box>
  )
}
