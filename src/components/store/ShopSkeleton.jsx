import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Skeleton from '@mui/material/Skeleton'
import { LoadingBar } from '@/components/brand/BrandLoader'
import { COLORS, EMBLEM } from '@/components/brand/logoGeometry'

/**
 * Loading state of /prodavnica: the same layout as ProdavnicaClient (title,
 * search bar, categories, product grid) with shimmering placeholders, so
 * the shop appears at once and the products fill in when they arrive.
 * Keep the spacing in step with ProdavnicaClient.jsx.
 */
export default function ShopSkeleton() {
  return (
    <Box
      role="status"
      aria-live="polite"
      sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 2, md: 4 }, py: { xs: 3, md: 6 } }}
    >
      <LoadingBar />

      {/* Header — the real text, it never changes */}
      <Stack spacing={1} sx={{ mb: { xs: 3, md: 4 } }}>
        <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: '0.18em', color: 'primary.main' }}>
          Асторија · Продавница
        </Typography>
        {/* Not an h1: the real page streams in with its own, and Google would see both */}
        <Typography variant="h3" component="p" sx={{ fontWeight: 800, fontSize: { xs: '2rem', md: '2.6rem' } }}>
          Продавница
        </Typography>
        <Skeleton variant="text" sx={{ maxWidth: 620, fontSize: '1rem' }} />
      </Stack>

      {/* Search + sort */}
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5} sx={{ mb: 3 }}>
        <Skeleton variant="rounded" height={56} sx={{ flex: 1, borderRadius: 2 }} />
        <Skeleton variant="rounded" height={56} sx={{ width: { md: 220 }, borderRadius: 2 }} />
      </Stack>

      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '260px 1fr' },
          gap: { xs: 3, md: 4 },
        }}
      >
        {/* Categories (desktop) */}
        <Stack spacing={1} sx={{ display: { xs: 'none', md: 'flex' } }}>
          <Skeleton variant="text" width={90} />
          {Array.from({ length: 9 }, (_, i) => (
            <Skeleton key={i} variant="rounded" height={36} sx={{ borderRadius: 2, width: `${92 - (i % 3) * 14}%` }} />
          ))}
        </Stack>

        <Box>
          {/* A small branded note, so it's clear something is happening */}
          <Stack direction="row" spacing={1.25} sx={{ alignItems: 'center', mb: 2, color: 'text.secondary' }}>
            <svg viewBox={`0 0 ${EMBLEM.size} ${EMBLEM.size}`} width="22" height="22" aria-hidden>
              <circle cx={EMBLEM.circle.cx} cy={EMBLEM.circle.cy} r={EMBLEM.circle.r} fill={COLORS.red} />
              <path className="brand-loader__star" d={EMBLEM.star} fill={COLORS.white} />
            </svg>
            <Typography variant="body2" sx={{ fontWeight: 600 }}>
              Ги вчитуваме производите
              <span className="brand-loader__dots" aria-hidden>
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </Typography>
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gap: { xs: 2, md: 3 },
              gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', lg: 'repeat(3, 1fr)' },
            }}
          >
            {Array.from({ length: 6 }, (_, i) => (
              <Box
                key={i}
                className="a-fade-in"
                style={{ '--d': `${i * 60}ms` }}
                sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 3, overflow: 'hidden', bgcolor: 'background.paper' }}
              >
                <Skeleton variant="rectangular" sx={{ width: '100%', height: 'auto', aspectRatio: '1 / 1' }} />
                <Box sx={{ p: 2 }}>
                  <Skeleton variant="text" sx={{ fontSize: '1.1rem' }} width="80%" />
                  <Skeleton variant="text" width="55%" />
                  <Skeleton variant="text" sx={{ fontSize: '1.4rem', mt: 1 }} width={90} />
                  <Skeleton variant="rounded" height={40} sx={{ mt: 1.5, borderRadius: 2 }} />
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>
    </Box>
  )
}
