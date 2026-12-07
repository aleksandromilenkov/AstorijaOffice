'use client' // Error boundaries must be Client Components

import { useEffect } from 'react'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Link from 'next/link'
import { company } from '@/content'

/**
 * Shown when a page fails to load (e.g. the database is briefly
 * unreachable). Header and footer stay; "Обиди се повторно" re-loads the page.
 */
export default function Error({ error, unstable_retry }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <Container maxWidth="sm" sx={{ py: { xs: 8, md: 12 }, textAlign: 'center' }}>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 900 }}>
        Нешто тргна наопаку
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1.5, mb: 4 }}>
        Страницата моментално не може да се вчита. Обидете се повторно за неколку секунди.
      </Typography>
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'center' }}>
        <Button variant="contained" onClick={() => unstable_retry()} sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
          Обиди се повторно
        </Button>
        <Button component={Link} href="/" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
          Кон почетната
        </Button>
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
        Ако проблемот продолжи, јавете ни се на{' '}
        <a href={company.phones[0].href} style={{ color: '#d71f2b', fontWeight: 700 }}>
          {company.phones[0].text}
        </a>
        .
      </Typography>
    </Container>
  )
}
