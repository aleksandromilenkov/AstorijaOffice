'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Rating from '@mui/material/Rating'
import Alert from '@mui/material/Alert'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded'
import AdminNav from '@/components/admin/AdminNav'
import SuccessToast from '@/components/admin/SuccessToast'
import { createClient } from '@/lib/supabase/client'
import { productPath } from '@/lib/seo'
import { formatDate } from '@/components/reviews/reviewFormat'

const STATUSES = [
  { key: 'pending', label: 'На чекање' },
  { key: 'approved', label: 'Одобрени' },
  { key: 'rejected', label: 'Одбиени' },
]

/**
 * Customer reviews: approve (shown on the site), reject (hidden), or delete.
 * New reviews arrive as "На чекање".
 */
export default function AdminReviewsPage() {
  const [status, setStatus] = useState('pending')
  const [reviews, setReviews] = useState([])
  const [counts, setCounts] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [busyId, setBusyId] = useState(null)

  const load = useCallback(async (which) => {
    const supabase = createClient()
    const [{ data, error: fetchError }, { data: all }] = await Promise.all([
      supabase
        .from('reviews')
        .select('id,created_at,name,city,rating,body,verified,status,products(title,slug)')
        .eq('status', which)
        .order('created_at', { ascending: false })
        .limit(200),
      supabase.from('reviews').select('status'),
    ])
    const c = {}
    for (const r of all ?? []) c[r.status] = (c[r.status] ?? 0) + 1
    return { data: data ?? [], counts: c, error: fetchError?.message ?? '' }
  }, [])

  useEffect(() => {
    let cancelled = false
    load(status).then((res) => {
      if (cancelled) return
      setReviews(res.data)
      setCounts(res.counts)
      setError(res.error)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [status, load])

  async function setReviewStatus(review, next) {
    setBusyId(review.id)
    const { error: updateError } = await createClient()
      .from('reviews')
      .update({ status: next, reviewed_at: new Date().toISOString() })
      .eq('id', review.id)
    setBusyId(null)
    if (updateError) {
      setError(updateError.message)
      return
    }
    setMessage(next === 'approved' ? 'Мислењето е одобрено и се гледа на страницата.' : 'Мислењето е одбиено.')
    const res = await load(status)
    setReviews(res.data)
    setCounts(res.counts)
  }

  async function remove(review) {
    if (!window.confirm(`Трајно да се избрише мислењето од „${review.name}“?`)) return
    setBusyId(review.id)
    const { error: deleteError } = await createClient().from('reviews').delete().eq('id', review.id)
    setBusyId(null)
    if (deleteError) {
      setError(deleteError.message)
      return
    }
    setMessage('Мислењето е избришано.')
    const res = await load(status)
    setReviews(res.data)
    setCounts(res.counts)
  }

  return (
    <Box sx={{ maxWidth: 980, mx: 'auto', px: 3, py: 4 }}>
      <AdminNav active="/admin/reviews" />
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        Мислења
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Новите мислења чекаат тука. Се гледаат на страницата дури откако ќе ги одобрите.
      </Typography>

      <ToggleButtonGroup
        exclusive
        value={status}
        onChange={(_, v) => {
          if (v) {
            setLoading(true)
            setStatus(v)
          }
        }}
        size="small"
        sx={{ mb: 3, flexWrap: 'wrap' }}
      >
        {STATUSES.map((s) => (
          <ToggleButton key={s.key} value={s.key} sx={{ textTransform: 'none', fontWeight: 700, px: 2 }}>
            {s.label} ({counts[s.key] ?? 0})
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      <SuccessToast message={message} onClose={() => setMessage('')} />

      {loading ? (
        <Typography>Се вчитува...</Typography>
      ) : reviews.length === 0 ? (
        <Typography color="text.secondary">Нема мислења тука.</Typography>
      ) : (
        <Stack spacing={1.5}>
          {reviews.map((r) => (
            <Paper key={r.id} variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 1, mb: 1 }}>
                <Rating value={r.rating} readOnly size="small" />
                <Typography sx={{ fontWeight: 700 }}>
                  {r.name}
                  {r.city ? `, ${r.city}` : ''}
                </Typography>
                {r.verified ? (
                  <Chip size="small" color="success" variant="outlined" icon={<VerifiedRoundedIcon />} label="Потврдена купувачка" />
                ) : null}
                <Typography variant="caption" color="text.secondary" sx={{ ml: 'auto' }}>
                  {formatDate(r.created_at)}
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
                {r.products ? (
                  <>
                    За производ:{' '}
                    <Link href={productPath(r.products.slug)} target="_blank">
                      {r.products.title}
                    </Link>
                  </>
                ) : (
                  'За продавницата (почетна страница)'
                )}
              </Typography>
              <Typography sx={{ whiteSpace: 'pre-line', mb: 2 }}>{r.body}</Typography>
              <Stack direction="row" spacing={1} sx={{ flexWrap: 'wrap', rowGap: 1 }}>
                {r.status !== 'approved' ? (
                  <Button variant="contained" color="success" size="small" disabled={busyId === r.id} onClick={() => setReviewStatus(r, 'approved')}>
                    Одобри
                  </Button>
                ) : null}
                {r.status !== 'rejected' ? (
                  <Button variant="outlined" size="small" disabled={busyId === r.id} onClick={() => setReviewStatus(r, 'rejected')}>
                    {r.status === 'approved' ? 'Скриј' : 'Одбиј'}
                  </Button>
                ) : null}
                <Button color="error" size="small" disabled={busyId === r.id} onClick={() => remove(r)}>
                  Избриши
                </Button>
              </Stack>
            </Paper>
          ))}
        </Stack>
      )}
    </Box>
  )
}
