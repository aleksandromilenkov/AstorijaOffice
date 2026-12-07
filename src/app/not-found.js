import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import LinkButton from '@/components/LinkButton'
import NotFoundSearch from '@/components/NotFoundSearch'
import { FOOTER_CATEGORIES } from '@/data/categoryPages'
import { categoryPath } from '@/lib/seo'
import { company } from '@/content'

export const metadata = {
  title: 'Страницата не е пронајдена — Асторија',
  robots: { index: false, follow: true },
}

/**
 * 404: a wrong or old address (or a product/category that no longer
 * exists). Offers search, the popular categories and the way home.
 */
export default function NotFound() {
  return (
    <Container maxWidth="md" sx={{ py: { xs: 6, md: 10 }, textAlign: 'center' }}>
      <Typography
        aria-hidden
        sx={{
          fontSize: { xs: '5.5rem', md: '8rem' },
          fontWeight: 900,
          lineHeight: 1,
          letterSpacing: '-0.04em',
          backgroundImage: 'linear-gradient(135deg, #d71f2b, #ff8a5b)',
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        }}
      >
        404
      </Typography>
      <Typography variant="h4" component="h1" sx={{ fontWeight: 900, mt: 1 }}>
        Страницата не е пронајдена
      </Typography>
      <Typography color="text.secondary" sx={{ mt: 1.5, mb: 4, fontSize: '1.05rem' }}>
        Адресата е погрешна или производот повеќе не постои. Пребарајте или изберете категорија.
      </Typography>

      <Box sx={{ maxWidth: 520, mx: 'auto' }}>
        <NotFoundSearch />
      </Box>

      <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, justifyContent: 'center', mt: 4 }}>
        {FOOTER_CATEGORIES.map((c) => (
          <LinkButton
            key={c.slug}
            href={categoryPath(c.slug)}
            variant="outlined"
            size="small"
            sx={{ textTransform: 'none', fontWeight: 600, borderRadius: 999 }}
          >
            {c.label}
          </LinkButton>
        ))}
      </Stack>

      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} sx={{ justifyContent: 'center', mt: 5 }}>
        <LinkButton href="/" variant="contained" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
          Кон почетната
        </LinkButton>
        <LinkButton href="/prodavnica" variant="outlined" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
          Продавница
        </LinkButton>
      </Stack>

      <Typography variant="body2" color="text.secondary" sx={{ mt: 4 }}>
        Не го најдовте тоа што го барате? Јавете ни се на{' '}
        <Box component="a" href={company.phones[0].href} sx={{ color: 'primary.main', fontWeight: 700 }}>
          {company.phones[0].text}
        </Box>
        .
      </Typography>
    </Container>
  )
}
