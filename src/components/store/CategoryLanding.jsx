'use client'

import Link from 'next/link'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Breadcrumbs from '@mui/material/Breadcrumbs'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import PhoneRoundedIcon from '@mui/icons-material/PhoneRounded'
import MailOutlineRoundedIcon from '@mui/icons-material/MailOutlineRounded'
import ProductCard from './ProductCard'
import WorksGrid from '@/components/works/WorksGrid'
import { ViberIcon } from '@/components/ace/ViberIcon'
import { categoryPath } from '@/lib/seo'
import { company } from '@/content'

/**
 * Category landing page (/vizitki, /nalepnici …): heading and introduction,
 * all products of the category, "печатење по ваш дизајн", questions and
 * answers, and links to the other categories. Data comes from the server
 * page (app/[kategorija]/page.js).
 */
export default function CategoryLanding({ category, page, benefits, faq, products, others, works = [] }) {
  const available = products.filter((p) => p.inStock)
  const from = available.length ? Math.min(...available.map((p) => p.price)) : null

  return (
    <Box sx={{ maxWidth: 1180, mx: 'auto', px: { xs: 2, md: 4 }, py: { xs: 3, md: 6 } }}>
      <Breadcrumbs sx={{ mb: 2 }}>
        <Link href="/" style={{ color: 'inherit', textDecoration: 'none' }}>
          Дома
        </Link>
        <Link href="/prodavnica" style={{ color: 'inherit', textDecoration: 'none' }}>
          Продавница
        </Link>
        <Typography color="text.primary" sx={{ fontWeight: 600 }}>
          {category.name}
        </Typography>
      </Breadcrumbs>

      {/* Heading + introduction */}
      <Box sx={{ maxWidth: 820, mb: { xs: 3, md: 4 } }}>
        <Typography
          variant="overline"
          sx={{ color: 'primary.main', fontWeight: 800, letterSpacing: '0.14em' }}
        >
          Асторија · {category.name}
        </Typography>
        <Typography
          variant="h3"
          component="h1"
          sx={{ fontWeight: 900, fontSize: { xs: '2rem', md: '2.8rem' }, lineHeight: 1.1, mt: 0.5 }}
        >
          {page.h1}
        </Typography>
        {page.intro.map((text) => (
          <Typography key={text} sx={{ mt: 2, fontSize: { xs: '1.02rem', md: '1.1rem' }, lineHeight: 1.65 }}>
            {text}
          </Typography>
        ))}

        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: { xs: 1, md: 2 }, mt: 2.5 }}>
          {benefits.map((text) => (
            <Stack key={text} direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
              <CheckCircleRoundedIcon sx={{ fontSize: 18, color: 'success.main' }} />
              <Typography sx={{ fontSize: '0.92rem', fontWeight: 600 }}>{text}</Typography>
            </Stack>
          ))}
        </Box>
      </Box>

      {/* Products */}
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 2 }}
      >
        <Typography variant="body2" color="text.secondary">
          {products.length === 0
            ? 'Моментално нема производи во оваа категорија.'
            : `${products.length} ${products.length === 1 ? 'производ' : 'производи'}${
                from != null ? ` · цени од ${from} ден.` : ''
              }`}
        </Typography>
        {products.length > 0 ? (
          <Button
            component={Link}
            href={`/prodavnica?cat=${encodeURIComponent(category.slug)}`}
            endIcon={<ArrowForwardRoundedIcon />}
            sx={{ textTransform: 'none', fontWeight: 700, alignSelf: { xs: 'flex-start', sm: 'auto' } }}
          >
            Пребарај и сортирај во продавницата
          </Button>
        ) : null}
      </Stack>

      {products.length > 0 ? (
        <Box
          sx={{
            display: 'grid',
            gap: { xs: 2, md: 3 },
            gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' },
          }}
        >
          {products.map((p, i) => (
            <Box key={p.id} sx={{ height: '100%' }}>
              <ProductCard product={p} priority={i < 4} />
            </Box>
          ))}
        </Box>
      ) : null}

      {/* Real printed jobs of this category */}
      {works.length > 0 ? (
        <Box sx={{ mt: { xs: 5, md: 7 } }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1}
            sx={{ justifyContent: 'space-between', alignItems: { sm: 'flex-end' }, mb: 2 }}
          >
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
              Наши работи — {category.name}
            </Typography>
            <Button
              component={Link}
              href={`/nashi-raboti?kategorija=${encodeURIComponent(category.slug)}`}
              endIcon={<ArrowForwardRoundedIcon />}
              sx={{ textTransform: 'none', fontWeight: 700, alignSelf: { xs: 'flex-start', sm: 'auto' } }}
            >
              Види ги сите наши работи
            </Button>
          </Stack>
          <WorksGrid works={works} />
        </Box>
      ) : null}

      {/* Custom printing */}
      {page.print || products.length === 0 ? (
        <Box
          sx={{
            mt: { xs: 5, md: 7 },
            p: { xs: 3, md: 4 },
            borderRadius: 4,
            color: '#fff',
            backgroundImage: 'linear-gradient(135deg, #1d2024, #2b3036)',
            display: 'grid',
            gap: 2,
            gridTemplateColumns: { xs: '1fr', md: '1.4fr 1fr' },
            alignItems: 'center',
          }}
        >
          <Box>
            <Typography variant="h5" component="h2" sx={{ fontWeight: 800 }}>
              {page.print ? 'Печатење по ваш дизајн' : 'Не го најдовте тоа што го барате?'}
            </Typography>
            <Typography sx={{ mt: 1, opacity: 0.85, lineHeight: 1.6 }}>
              {page.print
                ? 'Ви треба друга количина, формат или ваш текст, лого или дизајн? Пратете ни го дизајнот или опишете што ви треба и ќе ви направиме понуда.'
                : 'Јавете ни се или пишете ни — ќе ви кажеме дали можеме да го набавиме или отпечатиме.'}
            </Typography>
          </Box>
          <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, justifyContent: { md: 'flex-end' } }}>
            <Button
              component="a"
              href={company.phones[0].href}
              startIcon={<PhoneRoundedIcon />}
              variant="contained"
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 999, bgcolor: '#1f9d55', '&:hover': { bgcolor: '#1a8a4a' } }}
            >
              {company.phones[0].text}
            </Button>
            <Button
              component="a"
              href={`viber://chat?number=${encodeURIComponent(company.viber)}`}
              startIcon={<ViberIcon size={18} />}
              variant="contained"
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 999, bgcolor: '#7360f2', '&:hover': { bgcolor: '#6350e0' } }}
            >
              Viber
            </Button>
            <Button
              component="a"
              href={`mailto:${company.email}`}
              startIcon={<MailOutlineRoundedIcon />}
              variant="outlined"
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 999, color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }}
            >
              Е-пошта
            </Button>
          </Stack>
        </Box>
      ) : null}

      {/* Questions and answers */}
      <Box sx={{ mt: { xs: 5, md: 7 }, maxWidth: 820 }}>
        <Typography variant="h5" component="h2" sx={{ fontWeight: 800, mb: 2 }}>
          Често поставувани прашања
        </Typography>
        {faq.map(({ q, a }) => (
          <Accordion key={q} disableGutters elevation={0} sx={{ border: '1px solid', borderColor: 'divider', '&:not(:last-of-type)': { borderBottom: 0 }, '&::before': { display: 'none' } }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              {/* The Accordion already wraps this in an <h3> */}
              <Typography component="span" sx={{ fontWeight: 700 }}>
                {q}
              </Typography>
            </AccordionSummary>
            <AccordionDetails>
              <Typography color="text.secondary" sx={{ lineHeight: 1.6 }}>
                {a}
              </Typography>
            </AccordionDetails>
          </Accordion>
        ))}
      </Box>

      {/* Other categories */}
      {others.length > 0 ? (
        <Box sx={{ mt: { xs: 5, md: 7 } }}>
          <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1.5 }}>
            Други категории
          </Typography>
          <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1 }}>
            {others.map((c) => (
              <Box
                key={c.slug}
                component={Link}
                href={categoryPath(c.slug)}
                sx={{
                  fontSize: '0.9rem',
                  fontWeight: 600,
                  color: 'text.primary',
                  textDecoration: 'none',
                  border: '1px solid',
                  borderColor: 'divider',
                  borderRadius: 999,
                  px: 1.75,
                  py: 0.6,
                  '&:hover': { borderColor: 'primary.main', color: 'primary.main' },
                }}
              >
                {c.name}
              </Box>
            ))}
          </Box>
        </Box>
      ) : null}
    </Box>
  )
}
