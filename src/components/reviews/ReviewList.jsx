'use client'

import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Rating from '@mui/material/Rating'
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded'
import { formatDate } from './reviewFormat'

/** Approved reviews as cards. `reviews`: rows from public.reviews. */
export default function ReviewList({ reviews, columns = { xs: 1, sm: 2, md: 3 } }) {
  if (!reviews?.length) return null
  return (
    <Box
      sx={{
        display: 'grid',
        gap: 2,
        gridTemplateColumns: {
          xs: `repeat(${columns.xs ?? 1}, 1fr)`,
          sm: `repeat(${columns.sm ?? 2}, 1fr)`,
          md: `repeat(${columns.md ?? 3}, 1fr)`,
        },
      }}
    >
      {reviews.map((r) => (
        <Box
          key={r.id}
          component="article"
          sx={{
            p: 2.5,
            borderRadius: 3,
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            gap: 1,
          }}
        >
          <Rating value={r.rating} readOnly size="small" aria-label={`Оценка ${r.rating} од 5`} />
          <Typography sx={{ lineHeight: 1.6, whiteSpace: 'pre-line', flexGrow: 1 }}>{r.body}</Typography>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
            <Typography sx={{ fontWeight: 700, fontSize: '0.92rem' }}>
              {r.name}
              {r.city ? <Box component="span" sx={{ fontWeight: 400, color: 'text.secondary' }}>, {r.city}</Box> : null}
            </Typography>
            {r.verified ? (
              <Stack direction="row" spacing={0.4} sx={{ alignItems: 'center', color: 'success.main' }}>
                <VerifiedRoundedIcon sx={{ fontSize: 16 }} />
                <Typography sx={{ fontSize: '0.8rem', fontWeight: 600 }}>Потврдена купувачка</Typography>
              </Stack>
            ) : null}
          </Stack>
          <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary' }}>{formatDate(r.created_at)}</Typography>
        </Box>
      ))}
    </Box>
  )
}
