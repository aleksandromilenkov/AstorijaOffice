'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import { optimizedImage } from '@/lib/images'

export const PRODUCT_PLACEHOLDER = '/img/placeholder-product.svg'

/**
 * <img> for product photos that falls back to a branded placeholder when
 * the product has no image or the URL is broken (e.g. a deleted file).
 * Accepts the same `sx` / extra props as an MUI Box rendered as <img>.
 * `width`: the largest size it is shown at, in CSS px — Cloudinary photos are
 * then delivered resized and as WebP/AVIF (see lib/images.js).
 */
export default function ProductImg({ src, alt = '', sx, width, ...rest }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const broken = !src || failedSrc === src

  return (
    <Box
      component="img"
      src={broken ? PRODUCT_PLACEHOLDER : optimizedImage(src, width)}
      alt={alt}
      loading="lazy"
      onError={() => {
        if (src) setFailedSrc(src)
      }}
      sx={sx}
      {...rest}
    />
  )
}
