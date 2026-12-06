'use client'

import { useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Portal from '@mui/material/Portal'
import PhotoLibraryOutlinedIcon from '@mui/icons-material/PhotoLibraryOutlined'
import Gallery from '@/components/Gallery'
import ProductImg from '@/components/store/ProductImg'
import { optimizedImage } from '@/lib/images'

/**
 * Grid of printed jobs ("Наши работи"). Clicking a job opens its photos in the
 * full-screen gallery. With `filter`, category buttons above the grid
 * (`initialCategory`: a category slug to start with).
 *
 * `works`: [{ id, title, description, images, category: { name, slug } | null }]
 */
export default function WorksGrid({ works, filter = false, initialCategory = 'all' }) {
  const [category, setCategory] = useState(initialCategory)
  const [open, setOpen] = useState(null) // { items, index }

  const categories = useMemo(() => {
    const map = new Map()
    for (const w of works) if (w.category) map.set(w.category.slug, w.category.name)
    return [...map.entries()].map(([slug, name]) => ({ slug, name }))
  }, [works])

  const shown = category === 'all' ? works : works.filter((w) => w.category?.slug === category)

  function openWork(work) {
    setOpen({
      index: 0,
      items: work.images.map((src, i) => ({
        src: optimizedImage(src, 1600),
        label: work.images.length > 1 ? `${work.title} (${i + 1}/${work.images.length})` : work.title,
      })),
    })
  }

  return (
    <>
      {filter && categories.length > 1 ? (
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mb: 3 }} role="group" aria-label="Филтер по категорија">
          {[{ slug: 'all', name: 'Сите' }, ...categories].map((c) => {
            const active = c.slug === category
            return (
              <Box
                key={c.slug}
                component="button"
                type="button"
                aria-pressed={active}
                onClick={() => setCategory(c.slug)}
                sx={{
                  font: 'inherit',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  borderRadius: 999,
                  px: 2,
                  py: 0.75,
                  border: '1.5px solid',
                  borderColor: active ? 'primary.main' : 'divider',
                  bgcolor: active ? 'primary.main' : 'background.paper',
                  color: active ? '#fff' : 'text.primary',
                  transition: 'background-color 0.2s ease, border-color 0.2s ease',
                  '&:hover': { borderColor: 'primary.main' },
                }}
              >
                {c.name}
              </Box>
            )
          })}
        </Stack>
      ) : null}

      <Box sx={{ display: 'grid', gap: { xs: 1.5, md: 2.5 }, gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)', lg: 'repeat(4, 1fr)' } }}>
        {shown.map((w, i) => (
          <Box
            key={w.id}
            component="button"
            type="button"
            onClick={() => openWork(w)}
            aria-label={`Отвори ги фотографиите: ${w.title}`}
            sx={{
              p: 0,
              border: 0,
              font: 'inherit',
              textAlign: 'left',
              cursor: 'pointer',
              bgcolor: 'background.paper',
              borderRadius: 3,
              overflow: 'hidden',
              boxShadow: '0 1px 2px rgba(20,22,26,0.08)',
              transition: 'transform 0.3s ease, box-shadow 0.3s ease',
              '&:hover, &:focus-visible': { transform: 'translateY(-4px)', boxShadow: '0 18px 34px -22px rgba(20,22,26,0.5)' },
            }}
          >
            <Box sx={{ position: 'relative' }}>
              <ProductImg
                src={w.images[0]}
                alt={w.title}
                width={600}
                priority={i < 4}
                sx={{ width: '100%', aspectRatio: '1 / 1', objectFit: 'cover', display: 'block', bgcolor: 'grey.100' }}
              />
              {w.images.length > 1 ? (
                <Stack
                  direction="row"
                  spacing={0.5}
                  sx={{ position: 'absolute', right: 8, bottom: 8, alignItems: 'center', px: 1, py: 0.25, borderRadius: 999, bgcolor: 'rgba(20,22,26,0.7)', color: '#fff' }}
                >
                  <PhotoLibraryOutlinedIcon sx={{ fontSize: 15 }} />
                  <Typography sx={{ fontSize: '0.78rem', fontWeight: 700 }}>{w.images.length}</Typography>
                </Stack>
              ) : null}
            </Box>
            <Box sx={{ p: 1.5 }}>
              <Typography component="h3" sx={{ fontWeight: 700, fontSize: '0.95rem', lineHeight: 1.3 }}>
                {w.title}
              </Typography>
              {w.description ? (
                <Typography sx={{ fontSize: '0.82rem', color: 'text.secondary', mt: 0.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                  {w.description}
                </Typography>
              ) : null}
              {/* Category label only on the gallery page (category pages already say it) */}
              {filter && w.category ? (
                <Typography sx={{ fontSize: '0.75rem', color: 'primary.main', fontWeight: 700, mt: 0.75 }}>{w.category.name}</Typography>
              ) : null}
            </Box>
          </Box>
        ))}
      </Box>

      {open ? (
        <Portal>
          <Gallery items={open.items} initialIndex={open.index} onClose={() => setOpen(null)} />
        </Portal>
      ) : null}
    </>
  )
}
