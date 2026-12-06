'use client'

import { useEffect, useMemo, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import AdminNav from '@/components/admin/AdminNav'
import { createClient } from '@/lib/supabase/client'

const RANGES = [7, 30, 90]
const BAR = '#d71f2b'
const DEVICE = { mobile: 'Мобилен', tablet: 'Таблет', desktop: 'Компјутер' }
const COUNTRY = { MK: 'Македонија', RS: 'Србија', BG: 'Бугарија', AL: 'Албанија', GR: 'Грција', DE: 'Германија', AT: 'Австрија', CH: 'Швајцарија', US: 'САД', IT: 'Италија', SI: 'Словенија', HR: 'Хрватска', TR: 'Турција' }
const SHORT_MONTHS = ['јан', 'фев', 'мар', 'апр', 'мај', 'јун', 'јул', 'авг', 'сеп', 'окт', 'ное', 'дек']

const fmtDay = (iso) => {
  const d = new Date(`${iso}T12:00:00`)
  return `${d.getDate()} ${SHORT_MONTHS[d.getMonth()]}`
}
const fmtNum = (n) => Number(n || 0).toLocaleString('mk-MK')

/**
 * Visitor statistics from public.page_views (no cookies, no personal data):
 * visits and visitors per day, most visited pages, where visitors come from,
 * devices and countries.
 */
export default function AdminStatsPage() {
  const [days, setDays] = useState(30)
  const [stats, setStats] = useState(null)
  const [names, setNames] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    createClient()
      .rpc('page_view_stats', { p_days: days })
      .then(({ data, error: rpcError }) => {
        if (cancelled) return
        if (rpcError) setError(rpcError.message === 'not_admin' ? 'Само за администратори.' : rpcError.message)
        else {
          setError('')
          setStats(data)
        }
      })
    return () => {
      cancelled = true
    }
  }, [days])

  // Readable names for product and category addresses in "Најпосетени страници".
  useEffect(() => {
    let cancelled = false
    const supabase = createClient()
    Promise.all([supabase.from('products').select('slug,title'), supabase.from('categories').select('slug,name')]).then(
      ([p, c]) => {
        if (cancelled) return
        const map = {}
        for (const row of p.data ?? []) map[`/prodavnica/${row.slug}`] = row.title
        for (const row of c.data ?? []) map[`/${row.slug}`] = row.name
        setNames(map)
      },
    )
    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Box sx={{ maxWidth: 1180, mx: 'auto', px: 3, py: 4 }}>
      <AdminNav active="/admin/statistika" />
      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} sx={{ justifyContent: 'space-between', alignItems: { sm: 'center' }, mb: 3 }}>
        <Box>
          <Typography variant="h4" component="h1">Статистика</Typography>
          <Typography color="text.secondary">Посети на страницата — без колачиња и без лични податоци.</Typography>
        </Box>
        <ToggleButtonGroup exclusive size="small" value={days} onChange={(_, v) => v && setDays(v)} aria-label="Период">
          {RANGES.map((d) => (
            <ToggleButton key={d} value={d} sx={{ textTransform: 'none', fontWeight: 700, px: 2 }}>
              {d} дена
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Stack>

      {error ? <Alert severity="error">{error}</Alert> : null}
      {!stats && !error ? <Typography>Се вчитува...</Typography> : null}

      {stats ? (
        <Stack spacing={3}>
          <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(4, 1fr)' } }}>
            <Tile label="Прегледи на страници" value={fmtNum(stats.views)} />
            <Tile label="Посетители" value={fmtNum(stats.visitors)} hint="Различни посетители по ден" />
            <Tile label="Прегледи по посетител" value={stats.visitors ? (stats.views / stats.visitors).toFixed(1).replace('.', ',') : '—'} />
            <Tile label="Просечно посетители дневно" value={fmtNum(Math.round(stats.visitors / stats.days))} />
          </Box>

          <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
            <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 2 }}>Посетители по ден</Typography>
            <DailyChart days={stats.days} rows={stats.by_day} />
          </Paper>

          <Box sx={{ display: 'grid', gap: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' } }}>
            <BarList title="Најпосетени страници" rows={stats.pages.map((p) => ({ name: names[p.path] ?? (p.path === '/' ? 'Почетна' : p.path), sub: p.path !== '/' && names[p.path] ? p.path : null, views: p.views }))} />
            <BarList
              title="Од каде доаѓаат"
              empty="Сè уште нема посети од други страници."
              rows={[
                ...stats.referrers.map((r) => ({ name: r.name, views: r.views })),
                ...stats.sources.map((s) => ({ name: `кампања: ${s.name}`, views: s.views })),
              ].sort((a, b) => b.views - a.views)}
            />
            <BarList title="Уреди" rows={stats.devices.map((d) => ({ name: DEVICE[d.name] ?? d.name, views: d.views }))} total={stats.views} />
            <BarList title="Земји" empty="Земјата се гледа само на живата страница." rows={stats.countries.map((c) => ({ name: COUNTRY[c.name] ?? c.name, views: c.views }))} total={stats.views} />
          </Box>
        </Stack>
      ) : null}
    </Box>
  )
}

function Tile({ label, value, hint }) {
  return (
    <Paper variant="outlined" sx={{ p: 2.5, borderRadius: 3 }}>
      <Typography sx={{ fontSize: '0.85rem', color: 'text.secondary', fontWeight: 600 }}>{label}</Typography>
      <Typography sx={{ fontSize: '2rem', fontWeight: 900, lineHeight: 1.2, mt: 0.5 }}>{value}</Typography>
      {hint ? <Typography sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>{hint}</Typography> : null}
    </Paper>
  )
}

/** One bar per day (visitors), hover for the exact numbers; days without visits stay at 0. */
function DailyChart({ days, rows }) {
  const [hover, setHover] = useState(null)
  const series = useMemo(() => {
    const byDay = new Map(rows.map((r) => [r.day, r]))
    const out = []
    const today = new Date()
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today)
      d.setDate(today.getDate() - i)
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      const r = byDay.get(key)
      out.push({ day: key, visitors: r?.visitors ?? 0, views: r?.views ?? 0 })
    }
    return out
  }, [days, rows])
  const max = Math.max(1, ...series.map((s) => s.visitors))
  const tick = days <= 7 ? 1 : days <= 30 ? 5 : 15

  return (
    <Box>
      <Box sx={{ position: 'relative', height: 220, display: 'flex', alignItems: 'flex-end', gap: days > 60 ? '1px' : '2px', borderBottom: '1px solid', borderColor: 'divider' }}>
        {/* recessive grid: half and top */}
        {[0.5, 1].map((f) => (
          <Box key={f} sx={{ position: 'absolute', left: 0, right: 0, bottom: `${f * 100}%`, borderTop: '1px dashed', borderColor: 'divider', pointerEvents: 'none' }}>
            <Typography sx={{ position: 'absolute', right: 0, top: -18, fontSize: '0.7rem', color: 'text.secondary' }}>{fmtNum(Math.round(max * f))}</Typography>
          </Box>
        ))}
        {series.map((s, i) => (
          <Box
            key={s.day}
            onMouseEnter={() => setHover(i)}
            onMouseLeave={() => setHover(null)}
            sx={{ flex: 1, height: '100%', display: 'flex', alignItems: 'flex-end', cursor: 'default' }}
            aria-label={`${fmtDay(s.day)}: ${s.visitors} посетители, ${s.views} прегледи`}
            role="img"
          >
            <Box
              sx={{
                width: '100%',
                height: `${(s.visitors / max) * 100}%`,
                minHeight: s.visitors ? 2 : 0,
                bgcolor: BAR,
                opacity: hover === null || hover === i ? 1 : 0.45,
                borderRadius: '4px 4px 0 0',
                transition: 'opacity 0.15s ease',
              }}
            />
          </Box>
        ))}
        {hover !== null ? (
          <Box
            sx={{
              position: 'absolute',
              top: 0,
              left: `${((hover + 0.5) / series.length) * 100}%`,
              transform: `translateX(${hover > series.length / 2 ? '-105%' : '5%'})`,
              bgcolor: '#1d2024',
              color: '#fff',
              px: 1.25,
              py: 0.75,
              borderRadius: 1.5,
              pointerEvents: 'none',
              whiteSpace: 'nowrap',
              fontSize: '0.8rem',
              zIndex: 1,
            }}
          >
            <b>{fmtDay(series[hover].day)}</b>
            <br />
            {fmtNum(series[hover].visitors)} посетители · {fmtNum(series[hover].views)} прегледи
          </Box>
        ) : null}
      </Box>
      <Box sx={{ display: 'flex', mt: 0.75 }}>
        {series.map((s, i) => (
          <Typography key={s.day} sx={{ flex: 1, fontSize: '0.7rem', color: 'text.secondary', textAlign: 'center', overflow: 'visible', whiteSpace: 'nowrap' }}>
            {(series.length - 1 - i) % tick === 0 ? fmtDay(s.day) : ''}
          </Typography>
        ))}
      </Box>
    </Box>
  )
}

/** Labelled horizontal bars, one colour; the number is always written out. */
function BarList({ title, rows, total = null, empty = 'Нема податоци за овој период.' }) {
  const max = Math.max(1, ...rows.map((r) => r.views))
  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
      <Typography variant="h6" component="h2" sx={{ fontWeight: 800, mb: 1.5 }}>{title}</Typography>
      {rows.length === 0 ? (
        <Typography color="text.secondary" sx={{ fontSize: '0.9rem' }}>{empty}</Typography>
      ) : (
        <Stack spacing={1}>
          {rows.map((r) => (
            <Box key={`${r.name}-${r.sub ?? ''}`}>
              <Stack direction="row" sx={{ justifyContent: 'space-between', gap: 1 }}>
                <Typography sx={{ fontSize: '0.9rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={r.sub ?? r.name}>
                  {r.name}
                </Typography>
                <Typography sx={{ fontSize: '0.9rem', fontWeight: 700, flexShrink: 0 }}>
                  {fmtNum(r.views)}
                  {total ? <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}> · {Math.round((r.views / total) * 100)}%</Box> : null}
                </Typography>
              </Stack>
              <Box sx={{ height: 6, borderRadius: 3, bgcolor: 'rgba(215,31,43,0.1)', mt: 0.5 }}>
                <Box sx={{ height: '100%', width: `${(r.views / max) * 100}%`, bgcolor: BAR, borderRadius: 3 }} />
              </Box>
            </Box>
          ))}
        </Stack>
      )}
    </Paper>
  )
}
