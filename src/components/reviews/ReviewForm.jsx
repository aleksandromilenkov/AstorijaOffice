'use client'

import { useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Rating from '@mui/material/Rating'
import Alert from '@mui/material/Alert'
import Collapse from '@mui/material/Collapse'
import CircularProgress from '@mui/material/CircularProgress'
import { submitReview } from '@/app/reviews/actions'

const LABELS = { 1: 'Лошо', 2: 'Слабо', 3: 'Добро', 4: 'Многу добро', 5: 'Одлично' }

/**
 * "Оставете мислење" form. `productId` null = a review of the shop.
 * The review is saved as pending; it appears after the admin approves it.
 */
export default function ReviewForm({ productId = null, productTitle = null }) {
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(-1)
  const [name, setName] = useState('')
  const [city, setCity] = useState('')
  const [body, setBody] = useState('')
  const [proofOpen, setProofOpen] = useState(false)
  const [orderCode, setOrderCode] = useState('')
  const [phone, setPhone] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState(null)
  const honeypotRef = useRef(null)

  async function onSubmit(e) {
    e.preventDefault()
    if (sending) return
    setError('')
    if (!rating) {
      setError('Изберете оценка од 1 до 5 ѕвезди.')
      return
    }
    setSending(true)
    try {
      const result = await submitReview({
        productId,
        name,
        city,
        rating,
        body,
        orderCode: proofOpen ? orderCode : '',
        phone: proofOpen ? phone : '',
        website: honeypotRef.current?.value ?? '',
      })
      if (result.ok) setDone(result)
      else setError(result.error)
    } catch {
      setError('Мислењето не може да се испрати. Обидете се повторно.')
    } finally {
      setSending(false)
    }
  }

  if (done) {
    return (
      <Alert severity="success" sx={{ borderRadius: 3 }}>
        <Typography sx={{ fontWeight: 700 }}>Ви благодариме за мислењето!</Typography>
        <Typography variant="body2">
          Ќе се појави на страницата штом го одобриме
          {done.verified ? ', со ознака „Потврдена купувачка“.' : '.'}
        </Typography>
      </Alert>
    )
  }

  return (
    <Box
      component="form"
      onSubmit={onSubmit}
      sx={{ position: 'relative', p: { xs: 2.5, md: 3 }, borderRadius: 3, border: '1px solid', borderColor: 'divider', bgcolor: 'background.paper' }}
    >
      <Typography variant="h6" component="h3" sx={{ fontWeight: 800 }}>
        {productTitle ? `Оценете: ${productTitle}` : 'Оставете мислење'}
      </Typography>

      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center', mt: 1.5, mb: 2 }}>
        <Rating
          name={`rating-${productId ?? 'shop'}`}
          value={rating}
          size="large"
          onChange={(_, v) => setRating(v ?? 0)}
          onChangeActive={(_, v) => setHover(v)}
        />
        <Typography sx={{ color: 'text.secondary', fontWeight: 600 }}>
          {LABELS[hover !== -1 ? hover : rating] ?? 'Вашата оценка'}
        </Typography>
      </Stack>

      <Stack spacing={1.5}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
          <TextField label="Име *" size="small" fullWidth value={name} onChange={(e) => setName(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
          <TextField label="Град (опционално)" size="small" fullWidth value={city} onChange={(e) => setCity(e.target.value)} slotProps={{ htmlInput: { maxLength: 60 } }} />
        </Stack>
        <TextField
          label="Вашето мислење *"
          size="small"
          fullWidth
          multiline
          minRows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="пр. Одлично! Брзо и квалитетно."
          helperText={`${body.trim().length}/1000`}
          slotProps={{ htmlInput: { maxLength: 1000 } }}
        />

        <Button
          type="button"
          size="small"
          onClick={() => setProofOpen((v) => !v)}
          sx={{ alignSelf: 'flex-start', textTransform: 'none', fontWeight: 600, px: 0 }}
        >
          {proofOpen ? '− Без број на нарачка' : '+ Купивте онлајн? Додајте го бројот на нарачката за ознака „Потврдена купувачка“'}
        </Button>
        <Collapse in={proofOpen} unmountOnExit>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
            <TextField label="Број на нарачка" placeholder="пр. 0E0C4F3B" size="small" fullWidth value={orderCode} onChange={(e) => setOrderCode(e.target.value)} slotProps={{ htmlInput: { maxLength: 12 } }} />
            <TextField label="Телефон од нарачката" placeholder="07X-XXX-XXX" size="small" fullWidth value={phone} onChange={(e) => setPhone(e.target.value)} slotProps={{ htmlInput: { inputMode: 'tel', maxLength: 15 } }} />
          </Stack>
        </Collapse>

        {/* Honeypot: hidden from people; bots fill it in */}
        <Box
          component="input"
          ref={honeypotRef}
          type="text"
          name="website"
          tabIndex={-1}
          autoComplete="off"
          aria-hidden="true"
          defaultValue=""
          sx={{ position: 'absolute', left: '-9999px', width: 1, height: 1, opacity: 0 }}
        />

        {error ? <Alert severity="error">{error}</Alert> : null}

        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ alignItems: { sm: 'center' } }}>
          <Button type="submit" variant="contained" disabled={sending} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, minWidth: 160 }}>
            {sending ? <CircularProgress size={20} color="inherit" /> : 'Испрати мислење'}
          </Button>
          <Typography variant="caption" color="text.secondary">
            Мислењата се објавуваат по преглед. Не ги објавуваме бројот на нарачката и телефонот.
          </Typography>
        </Stack>
      </Stack>
    </Box>
  )
}
