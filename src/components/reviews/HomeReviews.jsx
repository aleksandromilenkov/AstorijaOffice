import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Rating from '@mui/material/Rating'
import { getShopReviews } from '@/lib/reviews'
import ReviewList from './ReviewList'
import ReviewFormToggle from './ReviewFormToggle'
import { reviewsLabel } from './reviewFormat'

/**
 * Home page "Што велат нашите клиенти": the latest approved reviews, the
 * average rating, and the form. Server component (ISR with the home page).
 * Before the first review is approved it only invites one.
 */
export default async function HomeReviews() {
  const { reviews, count, average } = await getShopReviews(6)

  return (
    <Box component="section" id="misljenja" aria-labelledby="reviews-heading" sx={{ py: { xs: 7, md: 10 }, bgcolor: '#f7f6f5' }}>
      <Container maxWidth="lg">
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ justifyContent: 'space-between', alignItems: { md: 'flex-end' }, mb: 4 }}
        >
          <Box>
            <Typography variant="overline" sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '0.14em' }}>
              Мислења
            </Typography>
            <Typography id="reviews-heading" variant="h3" component="h2" sx={{ fontWeight: 900, fontSize: { xs: '2rem', md: '2.6rem' } }}>
              Што велат нашите клиенти
            </Typography>
            {average != null ? (
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1 }}>
                <Rating value={average} precision={0.1} readOnly aria-label={`Просечна оценка ${average} од 5`} />
                <Typography sx={{ fontWeight: 800 }}>{String(average).replace('.', ',')}</Typography>
                <Typography color="text.secondary">· {reviewsLabel(count)}</Typography>
              </Stack>
            ) : (
              <Typography color="text.secondary" sx={{ mt: 1 }}>
                Нарачавте кај нас? Бидете први што ќе остави мислење.
              </Typography>
            )}
          </Box>
          <ReviewFormToggle />
        </Stack>

        <ReviewList reviews={reviews} />
      </Container>
    </Box>
  )
}
