'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Drawer from '@mui/material/Drawer'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import InputAdornment from '@mui/material/InputAdornment'
import Divider from '@mui/material/Divider'
import SearchIcon from '@mui/icons-material/Search'
import TuneIcon from '@mui/icons-material/Tune'
import CloseIcon from '@mui/icons-material/Close'
import ExpandMoreIcon from '@mui/icons-material/ExpandMore'
import { sortOptions, STORE_PAGE_SIZE } from '@/data/categories'
import { createClient } from '@/lib/supabase/client'
import ProductCard from './ProductCard'
import { matchesSearch } from '@/lib/transliterate'
import { effectivePrice, variantPrice } from '@/lib/pricing'

/**
 * The interactive "Продавница" view.
 *
 * Reads `?q=` (search) and `?cat=` (category) from the URL via
 * `useSearchParams` — this is what lets the Header's search bar drive
 * the same filter state without prop drilling.
 *
 * Categories and products are loaded from Supabase on mount.
 *
 * Filtering is local and instant; the URL only updates on submit or
 * category click, so typing in the page-level search bar doesn't fight
 * with the router. Header submissions replace the URL and re-mount the
 * inputs via the `key` derived from the search params.
 */
const PAGE_SIZE = STORE_PAGE_SIZE

// "?n=48" → 48 (at least one batch, at most a sane upper bound).
function countFromParam(value) {
  const n = Number.parseInt(value ?? '', 10)
  return Number.isFinite(n) ? Math.min(Math.max(PAGE_SIZE, n), 2000) : PAGE_SIZE
}

export default function ProdavnicaClient({
  initialQ = '',
  initialCat = 'all',
  initialProducts = null,
  initialCategories = null,
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  // URL is the source of truth for the initial filter state. Subsequent
  // user edits live in local state so typing doesn't fight with the
  // router. The page-level key on this component is changed by the
  // server route when `?q=` / `?cat=` change, which remounts us with
  // fresh state — no effect needed.
  const [search, setSearch] = useState(initialQ)
  const [category, setCategory] = useState(initialCat)
  const [sort, setSort] = useState('newest')
  const [filtersOpen, setFiltersOpen] = useState(false)
  // The server page passes the catalogue in (so it is in the HTML for Google);
  // the browser only loads it itself when that failed.
  const serverLoaded = Array.isArray(initialProducts) && Array.isArray(initialCategories)
  const [dbProducts, setDbProducts] = useState(initialProducts ?? [])
  const [dbCategories, setDbCategories] = useState(initialCategories ?? [])
  const [loadError, setLoadError] = useState('')

  useEffect(() => {
    if (serverLoaded) return undefined
    let cancelled = false

    async function loadStore() {
      try {
        const [productsResponse, categoriesResponse] = await Promise.all([
          supabase
            .from('products')
            .select('id,title,slug,description,image_url,images,price,sale_price,sale_ends_at,category_id,in_stock,created_at,specs,product_variants(id,price)')
            .order('created_at', { ascending: false }),
          supabase
            .from('categories')
            .select('id,name,slug')
            .order('created_at', { ascending: false }),
        ])

        if (cancelled) return

        if (productsResponse.error) {
          setLoadError(productsResponse.error.message)
        } else {
          setDbProducts(productsResponse.data ?? [])
        }

        if (categoriesResponse.error) {
          setLoadError((prev) => prev || categoriesResponse.error.message)
        } else {
          setDbCategories(categoriesResponse.data ?? [])
        }
      } catch (fetchError) {
        if (!cancelled) {
          setLoadError(fetchError.message ?? 'Не може да се вчитаат производите.')
        }
      }
    }

    loadStore()
    return () => {
      cancelled = true
    }
  }, [supabase, serverLoaded])

  const categoryKeyById = useMemo(() => {
    const map = new Map()
    dbCategories.forEach((cat) => {
      if (cat?.id) map.set(cat.id, cat.slug)
    })
    return map
  }, [dbCategories])

  const storeCategories = useMemo(() => {
    const dynamic = dbCategories
      .filter((cat) => cat && cat.slug && cat.name)
      .map((cat) => ({ key: cat.slug, label: cat.name, id: cat.id }))
    return [{ key: 'all', label: 'Сите' }, ...dynamic]
  }, [dbCategories])

  const mergedProducts = useMemo(() => {
    return dbProducts.map((product) => {
      const options = product.product_variants ?? []
      // With quantity options, show the cheapest option ("од ... ден.").
      const regular = options.length ? Math.min(...options.map((v) => v.price)) : product.price
      const current = options.length ? variantPrice(product, regular) : effectivePrice(product)
      return {
      id: product.id,
      name: product.title,
      slug: product.slug,
      description: product.description ?? '',
      specs: product.specs ?? [],
      hasVariants: options.length > 0,
      price: current,
      regularPrice: regular,
      imageUrl: product.image_url,
      hoverImageUrl: product.images?.[1] ?? null,
      inStock: product.in_stock ?? true,
      category: categoryKeyById.get(product.category_id) ?? 'all',
      createdAt: product.created_at,
      }
    })
  }, [dbProducts, categoryKeyById])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    let list = mergedProducts
    if (category && category !== 'all') {
      list = list.filter((p) => p.category === category)
    }
    if (q) {
      // Cyrillic or Latin, any spelling ("vizitki", "визитки"); specs count too.
      list = list.filter((p) =>
        [p.name, p.description, p.category, ...(p.specs ?? [])].some((field) =>
          matchesSearch(field, q),
        ),
      )
    }
    const sorted = list.slice()
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price)
    else if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price)
    // 'newest' keeps the original order — Supabase rows are already newest-first.
    return sorted
  }, [mergedProducts, search, category, sort])

  // Show PAGE_SIZE products, then the next PAGE_SIZE when the customer scrolls
  // near the end (or taps "Прикажи повеќе"). Any change of search, category
  // or sort starts again from the first PAGE_SIZE.
  const filterKey = `${search}|${category}|${sort}`
  // Start from ?n= in the address (read here, not on the server: "Back" may
  // rebuild this view from a cached render that had no ?n=).
  const [page, setPage] = useState(() => ({
    key: filterKey,
    count: countFromParam(searchParams.get('n')),
  }))
  const visibleCount = page.key === filterKey ? page.count : PAGE_SIZE
  const visible = filtered.slice(0, visibleCount)
  const remaining = filtered.length - visible.length
  const showMore = useCallback(
    () => setPage({ key: filterKey, count: visibleCount + PAGE_SIZE }),
    [filterKey, visibleCount],
  )

  // Remember how far the list goes in the address (?n=48), so "Back" from a
  // product page returns to the same spot instead of the first 24.
  useEffect(() => {
    const url = new URL(window.location.href)
    const current = url.searchParams.get('n')
    const wanted = visibleCount > PAGE_SIZE ? String(visibleCount) : null
    if (current === wanted) return
    if (wanted) url.searchParams.set('n', wanted)
    else url.searchParams.delete('n')
    // `null` state: Next.js then syncs its router with the new address
    window.history.replaceState(null, '', url)
  }, [visibleCount])

  // Load the next batch automatically a little before the end is reached.
  const sentinelRef = useRef(null)
  useEffect(() => {
    const el = sentinelRef.current
    if (!el || remaining <= 0 || typeof IntersectionObserver === 'undefined') return undefined
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) showMore()
      },
      { rootMargin: '0px 0px 700px 0px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [remaining, showMore])

  const moreHref = useMemo(() => {
    const params = new URLSearchParams(searchParams.toString())
    params.set('n', String(visibleCount + PAGE_SIZE))
    return `/prodavnica?${params}`
  }, [searchParams, visibleCount])

  const pushUrl = (nextQ, nextCat) => {
    const params = new URLSearchParams(searchParams.toString())
    if (nextQ) params.set('q', nextQ)
    else params.delete('q')
    if (nextCat && nextCat !== 'all') params.set('cat', nextCat)
    else params.delete('cat')
    params.delete('n') // a new filter starts from the first page again
    const qs = params.toString()
    router.replace(qs ? `/prodavnica?${qs}` : '/prodavnica', { scroll: false })
  }

  const onSubmitSearch = (e) => {
    e.preventDefault()
    pushUrl(search, category)
  }

  const onPickCategory = (key) => {
    setCategory(key)
    pushUrl(search, key)
    setFiltersOpen(false)
  }

  const activeCat = storeCategories.find((c) => c.key === category) || storeCategories[0]

  const sidebar = (
    <Box>
      <Typography
        variant="overline"
        sx={{ fontWeight: 800, letterSpacing: '0.14em', color: 'text.secondary' }}
      >
        Категории
      </Typography>
      <Stack spacing={0.5} sx={{ mt: 1.5 }}>
        {storeCategories.map((c) => {
          const selected = c.key === category
          return (
            <Button
              key={c.key}
              // A real link, so search engines can follow it to the category page;
              // clicks still filter in place without a page load.
              component="a"
              href={c.key === 'all' ? '/prodavnica' : `/prodavnica?cat=${encodeURIComponent(c.key)}`}
              onClick={(e) => {
                e.preventDefault()
                onPickCategory(c.key)
              }}
              fullWidth
              disableRipple
              sx={{
                justifyContent: 'flex-start',
                textTransform: 'none',
                fontWeight: selected ? 800 : 600,
                color: selected ? 'primary.main' : 'text.primary',
                bgcolor: selected ? 'rgba(215,31,43,0.08)' : 'transparent',
                px: 1.5,
                py: 1.25,
                borderRadius: 2,
                '&:hover': { bgcolor: 'rgba(215,31,43,0.06)' },
              }}
            >
              {c.label}
            </Button>
          )
        })}
      </Stack>
    </Box>
  )

  return (
    <Box sx={{ maxWidth: 1280, mx: 'auto', px: { xs: 2, md: 4 }, py: { xs: 3, md: 6 } }}>
      {loadError ? (
        <Box
          sx={{
            mb: 3,
            p: 2,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'warning.light',
            bgcolor: 'warning.50',
          }}
        >
          <Typography variant="body2" color="warning.dark">
            Не може да се вчитаат производите од базата: {loadError}
          </Typography>
        </Box>
      ) : null}
      {/* Page header */}
      <Stack spacing={1} sx={{ mb: { xs: 3, md: 4 } }}>
        <Typography variant="overline" sx={{ fontWeight: 800, letterSpacing: '0.18em', color: 'primary.main' }}>
          Асторија · Продавница
        </Typography>
        <Typography variant="h3" component="h1" sx={{ fontWeight: 800, fontSize: { xs: '2rem', md: '2.6rem' } }}>
          Продавница
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 720 }}>
          Изберете од нашите најпопуларни производи за печатење. Бесплатна испорака низ цела Македонија. Сите цени се со вклучен ДДВ.
        </Typography>
      </Stack>

      {/* Top bar: search + sort */}
      <Stack
        direction={{ xs: 'column', md: 'row' }}
        spacing={1.5}
        sx={{ mb: 3, alignItems: { md: 'center' } }}
      >
        <Box
          component="form"
          onSubmit={onSubmitSearch}
          sx={{ flex: 1, display: 'flex' }}
          role="search"
        >
          <TextField
            key={`q-${initialQ}`}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Пребарај производи..."
            fullWidth
            size="medium"
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon color="action" />
                  </InputAdornment>
                ),
              },
            }}
            sx={{
              '& .MuiOutlinedInput-root': { borderRadius: 2 },
            }}
          />
        </Box>

        {/* Phones: the button keeps its size, the sort box takes the rest */}
        <Stack direction="row" spacing={1.5} sx={{ alignItems: 'stretch', minWidth: 0 }}>
          <Button
            variant="outlined"
            startIcon={<TuneIcon />}
            onClick={() => setFiltersOpen(true)}
            sx={{
              display: { xs: 'inline-flex', md: 'none' },
              flexShrink: 0,
              whiteSpace: 'nowrap',
              px: 2,
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: 2,
            }}
          >
            Категории
          </Button>

          <Select
            size="medium"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            sx={{
              flex: { xs: 1, md: 'none' },
              minWidth: 0,
              width: { md: 220 },
              borderRadius: 2,
              '& .MuiSelect-select': { py: 1.1 },
            }}
          >
            {sortOptions.map((o) => (
              <MenuItem key={o.key} value={o.key}>
                {o.label}
              </MenuItem>
            ))}
          </Select>
        </Stack>
      </Stack>

      {/* Body: sidebar (desktop) + grid */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '260px 1fr' },
          gap: { xs: 3, md: 4 },
        }}
      >
        <Box sx={{ display: { xs: 'none', md: 'block' } }}>{sidebar}</Box>

        <Box>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            {filtered.length === 0
              ? 'Нема резултати'
              : `Прикажани ${filtered.length} ${filtered.length === 1 ? 'производ' : 'производи'}${
                  activeCat && activeCat.key !== 'all' ? ` во „${activeCat.label}“` : ''
                }`}
          </Typography>

          {filtered.length === 0 ? (
            <Box
              sx={{
                py: 8,
                textAlign: 'center',
                border: '1px dashed',
                borderColor: 'divider',
                borderRadius: 3,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: 700, mb: 1 }}>
                Нема производи за овој филтер
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                Пробајте поинаква категорија или пребарување.
              </Typography>
              <Button
                variant="contained"
                onClick={() => onPickCategory('all')}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
              >
                Прикажи сè
              </Button>
            </Box>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gap: { xs: 2, md: 3 },
                gridTemplateColumns: {
                  xs: '1fr',
                  sm: 'repeat(2, 1fr)',
                  lg: 'repeat(3, 1fr)',
                },
              }}
            >
              {visible.map((p, i) => (
                <Box
                  key={p.id}
                  className="a-fade-up"
                  // Each new batch staggers in from its own first card
                  style={{ '--d': `${Math.min(i % PAGE_SIZE, 8) * 70}ms` }}
                  sx={{ height: '100%' }}
                >
                  <ProductCard product={p} />
                </Box>
              ))}
            </Box>
          )}

          {remaining > 0 ? (
            <Stack ref={sentinelRef} spacing={1.25} sx={{ alignItems: 'center', mt: { xs: 4, md: 5 } }}>
              <Typography variant="body2" color="text.secondary">
                Прикажани {visible.length} од {filtered.length}
              </Typography>
              {/* A real link, so search engines can reach every product; in the
                  browser it just shows the next batch without reloading. */}
              <Button
                component={Link}
                href={moreHref}
                scroll={false}
                onClick={(e) => {
                  e.preventDefault()
                  showMore()
                }}
                variant="outlined"
                size="large"
                endIcon={<ExpandMoreIcon />}
                sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2, px: 3 }}
              >
                Прикажи повеќе ({remaining})
              </Button>
            </Stack>
          ) : null}
        </Box>
      </Box>

      {/* Mobile off-canvas filter drawer */}
      <Drawer
        anchor="left"
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        slotProps={{ paper: { sx: { width: 280, p: 2.5 } } }}
      >
        <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 2 }}>
          <Typography variant="h6" sx={{ fontWeight: 800 }}>
            Категории
          </Typography>
          <IconButton onClick={() => setFiltersOpen(false)} aria-label="Затвори">
            <CloseIcon />
          </IconButton>
        </Stack>
        <Divider sx={{ mb: 1.5 }} />
        {sidebar}
      </Drawer>
    </Box>
  )
}