'use client'

import { useState } from 'react'
import Reveal from '@/components/Reveal'
import Container from '@mui/material/Container'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import LinkButton from '@/components/LinkButton'
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded'
import Portal from '@mui/material/Portal'
import Gallery from './Gallery'
import { products } from '@/content'

// 480 px WebP thumbnails of public/img/products/shirtN.jpg (the grid tiles);
// the full-screen gallery uses the larger shirtN.webp.
const SHIRTS = Array.from({ length: products.shirtCount }, (_, i) => `/img/products/shirt${i + 1}-thumb.webp`)

export default function Products() {
  const [galleryStart, setGalleryStart] = useState(null)

  return (
    <>
      <Box component="section" id="products" sx={{ py: 8, bgcolor: 'background.paper' }}>
        <Container maxWidth="lg">
          <Typography variant="h4" align="center" sx={{ mb: 1, fontWeight: 700 }}>
            {products.title}
          </Typography>
          <Typography align="center" color="text.secondary" sx={{ mb: 5, fontSize: '0.95rem' }}>
            {products.description}
          </Typography>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(3, 1fr)',
                sm: 'repeat(4, 1fr)',
                md: 'repeat(6, 1fr)',
              },
              gap: { xs: 1, sm: 1.5 },
            }}
          >
            {SHIRTS.map((src, i) => (
              // A real button: also opens the gallery from the keyboard
              <Reveal
                key={i}
                component="button"
                type="button"
                y={14}
                delay={Math.min(i, 11) * 30}
                onClick={() => setGalleryStart(i)}
                aria-label={`Отвори ја сликата ${i + 1} во галеријата`}
                sx={{ display: 'block', width: '100%', p: 0, border: 0, background: 'none', cursor: 'pointer', font: 'inherit' }}
              >
                <Box
                  sx={{
                    transition: 'transform 0.3s ease',
                    'button:hover > &, button:focus-visible > &': { transform: 'scale(1.03)' },
                    aspectRatio: '1 / 1',
                    borderRadius: 1.5,
                    overflow: 'hidden',
                    bgcolor: '#f5f5f5',
                    position: 'relative',
                  }}
                >
                  <Box
                    component="img"
                    src={src}
                    alt={`Отпечатена маичка ${i + 1}`}
                    loading="lazy"
                    width={480}
                    height={480}
                    sx={{
                      width: '100%',
                      height: '100%',
                      objectFit: 'cover',
                      display: 'block',
                      transition: 'transform 0.35s ease',
                    }}
                  />
                  <Box
                    className="overlay"
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(215,31,43,0.3)',
                      opacity: 0,
                      transition: 'opacity 0.25s',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      '&:hover': { opacity: 1 },
                    }}
                  >
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: '50%',
                        border: '1.5px solid #fff',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                        <path
                          d="M3 8h10M8 3l5 5-5 5"
                          stroke="white"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </Box>
                  </Box>
                </Box>
              </Reveal>
            ))}
          </Box>
          <Box sx={{ textAlign: 'center', mt: 4 }}>
            <LinkButton
              href="/nashi-raboti"
              variant="outlined"
              endIcon={<ArrowForwardRoundedIcon />}
              sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
            >
              Види ги сите наши работи
            </LinkButton>
          </Box>
        </Container>
      </Box>

      {galleryStart !== null && (
        // Portal: render the full-screen viewer at <body>, so no ancestor
        // (transforms, filters, overflow) can ever trap or clip it.
        <Portal>
          <Gallery initialIndex={galleryStart} onClose={() => setGalleryStart(null)} />
        </Portal>
      )}
    </>
  )
}
