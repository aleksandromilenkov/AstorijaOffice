import Box from '@mui/material/Box'
import Container from '@mui/material/Container'
import Typography from '@mui/material/Typography'
import LinkButton from '@/components/LinkButton'
import WorksGrid from '@/components/works/WorksGrid'
import { getWorks } from '@/lib/works'
import { SITE_NAME, breadcrumbJsonLd, jsonLdHtml, DEFAULT_OG_IMAGE } from '@/lib/seo'

const TITLE = 'Наши работи'
const DESCRIPTION =
  'Галерија на отпечатени работи од печатница Асторија, Свети Николе: маички, визитки, налепници, флаери и брендирани производи за фирми, клубови и настани.'

export const metadata = {
  title: `${TITLE} (Nashi raboti) — ${SITE_NAME}`,
  description: DESCRIPTION,
  alternates: { canonical: '/nashi-raboti' },
  openGraph: { type: 'website', title: `${TITLE} — ${SITE_NAME}`, description: DESCRIPTION, url: '/nashi-raboti', siteName: SITE_NAME, locale: 'mk_MK', images: [DEFAULT_OG_IMAGE] },
}

/**
 * /nashi-raboti — the gallery of real printed jobs, managed in
 * /admin/works. ?kategorija=maicki opens it filtered (links from the
 * category pages).
 */
export default async function WorksPage({ searchParams }) {
  const sp = (await searchParams) || {}
  const initialCategory = typeof sp.kategorija === 'string' ? sp.kategorija : 'all'

  let works = []
  try {
    works = await getWorks()
  } catch (error) {
    console.error('Works page: loading failed:', error)
  }

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLdHtml(
          breadcrumbJsonLd([
            { name: SITE_NAME, path: '/' },
            { name: TITLE, path: '/nashi-raboti' },
          ]),
        )}
      />
      <Container maxWidth="lg" sx={{ py: { xs: 4, md: 7 } }}>
        <Box sx={{ maxWidth: 760, mb: { xs: 3, md: 4 } }}>
          <Typography variant="overline" sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '0.14em' }}>
            Асторија · Галерија
          </Typography>
          <Typography variant="h3" component="h1" sx={{ fontWeight: 900, fontSize: { xs: '2.1rem', md: '2.8rem' } }}>
            {TITLE}
          </Typography>
          <Typography sx={{ mt: 1.5, fontSize: { xs: '1.02rem', md: '1.1rem' }, lineHeight: 1.65, color: 'text.secondary' }}>
            Дел од работите што ги отпечативме за наши клиенти — маички, визитки, налепници и брендирани производи.
            Кликнете на работа за да ги видите сите фотографии.
          </Typography>
        </Box>

        {works.length > 0 ? (
          <WorksGrid works={works} filter initialCategory={initialCategory} />
        ) : (
          <Typography color="text.secondary">Галеријата наскоро ќе биде пополнета.</Typography>
        )}

        <Box sx={{ mt: { xs: 5, md: 7 }, textAlign: 'center' }}>
          <Typography sx={{ fontWeight: 700, mb: 1.5 }}>Сакате нешто слично со ваш дизајн?</Typography>
          <LinkButton href="/contact" variant="contained" sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}>
            Побарај понуда
          </LinkButton>
        </Box>
      </Container>
    </>
  )
}
