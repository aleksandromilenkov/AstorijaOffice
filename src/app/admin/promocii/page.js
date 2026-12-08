'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Alert from '@mui/material/Alert'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Autocomplete from '@mui/material/Autocomplete'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import CircularProgress from '@mui/material/CircularProgress'
import AddIcon from '@mui/icons-material/Add'
import EditIcon from '@mui/icons-material/Edit'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import AdminNav from '@/components/admin/AdminNav'
import SuccessToast from '@/components/admin/SuccessToast'
import { createClient } from '@/lib/supabase/client'
import { isOnSale, discountPercent } from '@/lib/pricing'
import { formatDateTimeSkopje } from '@/lib/dates'
import { productPath } from '@/lib/seo'

/**
 * Promotions: every product with a promo price in one place — add, edit,
 * extend, feature on the home page, or stop.
 *
 * A promotion is stored on the product itself (see migration
 * 20261124100000_product_promotions.sql):
 *   sale_price          promo price (NULL = no promotion)
 *   sale_ends_at        end (NULL = until stopped by hand)
 *   meta.promo_featured 1, 2, … = order on the home page (it shows the first two)
 * The checkout charges the promo price only while it is active, and products
 * with quantity options get the same % off on every option.
 *
 * Shop pages refresh within about a minute after a change.
 */

const FEATURED_OPTIONS = [
  { value: '', label: 'Не (по големина на попустот)' },
  { value: '1', label: '1 — прва на почетната страница' },
  { value: '2', label: '2 — втора на почетната страница' },
  { value: '3', label: '3 — само на страницата Промоции' },
  { value: '4', label: '4 — само на страницата Промоции' },
]

const DAY = 24 * 60 * 60 * 1000

// Date → value for <input type="datetime-local"> in local time.
function toLocalInputValue(date) {
  if (!date) return ''
  const d = new Date(date)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

// Quick end dates: the end of the day N days from now / end of this month.
function endOfDayIn(days) {
  const d = new Date(Date.now() + days * DAY)
  d.setHours(23, 59, 0, 0)
  return d
}
function endOfMonth() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 0, 0)
}

function featuredRank(product) {
  const rank = Number(product.meta?.promo_featured)
  return Number.isFinite(rank) && rank > 0 ? rank : null
}

function hasVariants(product) {
  return (product.product_variants ?? []).length > 0
}

function endText(product) {
  if (!product.sale_ends_at) return 'Без краен рок — трае додека не ја отстраните'
  const end = new Date(product.sale_ends_at)
  const when = formatDateTimeSkopje(product.sale_ends_at)
  const ms = end.getTime() - Date.now()
  if (ms <= 0) return `Истече на ${when}`
  const days = Math.floor(ms / DAY)
  const left = days >= 1 ? `уште ${days} ${days === 1 ? 'ден' : 'дена'}` : 'завршува денес'
  return `До ${when} (${left})`
}

const EMPTY_FORM = { productId: null, salePrice: '', percent: '', endsAt: '', featured: '' }

export default function AdminPromotionsPage() {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  // Add / edit dialog
  const [dialogMode, setDialogMode] = useState(null) // 'add' | 'edit' | null
  const [form, setForm] = useState(EMPTY_FORM)
  const [formError, setFormError] = useState('')
  const [saving, setSaving] = useState(false)

  // Remove confirmation
  const [removing, setRemoving] = useState(null) // product
  const [removeBusy, setRemoveBusy] = useState(false)

  const load = useCallback(async () => {
    const { data, error: fetchError } = await createClient()
      .from('products')
      .select('id,title,slug,image_url,price,sale_price,sale_ends_at,in_stock,meta,product_variants(id)')
      .order('title', { ascending: true })
    return { data: data ?? [], error: fetchError?.message ?? '' }
  }, [])

  const reload = useCallback(async () => {
    const res = await load()
    setProducts(res.data)
    setError(res.error)
    setLoading(false)
  }, [load])

  useEffect(() => {
    let cancelled = false
    load().then((res) => {
      if (cancelled) return
      setProducts(res.data)
      setError(res.error)
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [load])

  const { active, expired } = useMemo(() => {
    const withPromo = products.filter((p) => p.sale_price != null)
    const byRank = (a, b) => {
      const ra = featuredRank(a) ?? Infinity
      const rb = featuredRank(b) ?? Infinity
      if (ra !== rb) return ra < rb ? -1 : 1
      return discountPercent(b.price, b.sale_price) - discountPercent(a.price, a.sale_price)
    }
    return {
      active: withPromo.filter((p) => isOnSale(p)).sort(byRank),
      expired: withPromo
        .filter((p) => !isOnSale(p))
        .sort((a, b) => new Date(b.sale_ends_at) - new Date(a.sale_ends_at)),
    }
  }, [products])

  const selected = products.find((p) => p.id === form.productId) ?? null

  // ---- dialog -------------------------------------------------------------

  function openAdd() {
    setForm({ ...EMPTY_FORM, endsAt: toLocalInputValue(endOfDayIn(14)) })
    setFormError('')
    setDialogMode('add')
  }

  function openEdit(product) {
    const rank = featuredRank(product)
    // An expired promotion opens with a fresh end date, ready to extend.
    const endsAt = isOnSale(product)
      ? toLocalInputValue(product.sale_ends_at)
      : toLocalInputValue(endOfDayIn(14))
    setForm({
      productId: product.id,
      salePrice: String(product.sale_price),
      percent: String(discountPercent(product.price, product.sale_price)),
      endsAt,
      featured: rank && rank <= 4 ? String(rank) : '',
    })
    setFormError('')
    setDialogMode('edit')
  }

  function pickProduct(product) {
    if (product?.sale_price != null) {
      // Already has a promotion: edit that one instead of starting over.
      openEdit(product)
      return
    }
    setForm((f) => ({ ...f, productId: product?.id ?? null, salePrice: '', percent: '' }))
  }

  // Promo price and % are linked: typing one fills in the other.
  function changeSalePrice(value) {
    const n = Number(value)
    const percent =
      selected && value !== '' && Number.isFinite(n) ? String(discountPercent(selected.price, n) || '') : ''
    setForm((f) => ({ ...f, salePrice: value, percent }))
  }
  function changePercent(value) {
    const n = Number(value)
    const salePrice =
      selected && value !== '' && Number.isFinite(n) && n > 0 && n < 100
        ? String(Math.round(selected.price * (1 - n / 100)))
        : ''
    setForm((f) => ({ ...f, percent: value, salePrice }))
  }

  async function save() {
    if (!selected) {
      setFormError('Изберете продукт.')
      return
    }
    const sale = Number(form.salePrice)
    if (form.salePrice === '' || !Number.isInteger(sale) || sale < 0 || sale >= selected.price) {
      setFormError(`Промо цената мора да биде цел број помал од редовната цена (${selected.price} MKD).`)
      return
    }
    let endsIso = null
    if (form.endsAt) {
      const end = new Date(form.endsAt)
      if (Number.isNaN(end.getTime())) {
        setFormError('Невалиден датум за крај.')
        return
      }
      if (end.getTime() <= Date.now()) {
        setFormError('Крајот на промоцијата мора да биде во иднина.')
        return
      }
      endsIso = end.toISOString()
    }

    const meta = { ...(selected.meta ?? {}) }
    if (form.featured) meta.promo_featured = Number(form.featured)
    else delete meta.promo_featured

    setSaving(true)
    const { error: saveError } = await createClient()
      .from('products')
      .update({ sale_price: sale, sale_ends_at: endsIso, meta })
      .eq('id', selected.id)
    setSaving(false)
    if (saveError) {
      setFormError(saveError.message)
      return
    }
    setDialogMode(null)
    setMessage(dialogMode === 'add' ? 'Промоцијата е додадена.' : 'Промоцијата е зачувана.')
    reload()
  }

  async function confirmRemove() {
    const product = removing
    const meta = { ...(product.meta ?? {}) }
    delete meta.promo_featured
    setRemoveBusy(true)
    const { error: removeError } = await createClient()
      .from('products')
      .update({ sale_price: null, sale_ends_at: null, meta })
      .eq('id', product.id)
    setRemoveBusy(false)
    setRemoving(null)
    if (removeError) {
      setError(removeError.message)
      return
    }
    setMessage(`Промоцијата за „${product.title}“ е отстранета.`)
    reload()
  }

  // ---- render -------------------------------------------------------------

  const previewSale = Number(form.salePrice)
  const previewOk =
    selected && form.salePrice !== '' && Number.isInteger(previewSale) && previewSale < selected.price

  return (
    <Box sx={{ maxWidth: 980, mx: 'auto', px: 3, py: 4 }}>
      <AdminNav active="/admin/promocii" />

      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={2}
        sx={{ mb: 1, alignItems: { sm: 'center' }, justifyContent: 'space-between' }}
      >
        <Typography variant="h4" component="h1">
          Промоции
        </Typography>
        <Button variant="contained" startIcon={<AddIcon />} onClick={openAdd} sx={{ textTransform: 'none' }}>
          Додади промоција
        </Button>
      </Stack>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Активните промоции се прикажуваат на страницата{' '}
        <Link href="/promocii" target="_blank">
          Промоции
        </Link>{' '}
        и со прецртана цена во продавницата. Првите две се прикажуваат и на почетната страница.
        Промените се гледаат на сајтот за околу една минута.
      </Typography>

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
          {error}
        </Alert>
      ) : null}

      {loading ? (
        <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
          <CircularProgress />
        </Box>
      ) : (
        <>
          <Typography variant="h6" component="h2" sx={{ mb: 1.5 }}>
            Активни ({active.length})
          </Typography>
          {active.length === 0 ? (
            <Paper sx={{ p: 3, mb: 4, textAlign: 'center' }}>
              <Typography color="text.secondary">
                Нема активни промоции. Кликнете „Додади промоција“ за да започнете.
              </Typography>
            </Paper>
          ) : (
            <Stack spacing={1.5} sx={{ mb: 4 }}>
              {active.map((p) => (
                <PromoRow key={p.id} product={p} onEdit={openEdit} onRemove={setRemoving} />
              ))}
            </Stack>
          )}

          {expired.length > 0 ? (
            <>
              <Typography variant="h6" component="h2" sx={{ mb: 0.5 }}>
                Истечени ({expired.length})
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
                Не се прикажуваат на сајтот и купувачите плаќаат редовна цена. Продолжете ги со
                „Измени“ или отстранете ги.
              </Typography>
              <Stack spacing={1.5}>
                {expired.map((p) => (
                  <PromoRow key={p.id} product={p} expired onEdit={openEdit} onRemove={setRemoving} />
                ))}
              </Stack>
            </>
          ) : null}
        </>
      )}

      {/* ---- add / edit ---- */}
      <Dialog open={Boolean(dialogMode)} onClose={() => !saving && setDialogMode(null)} fullWidth maxWidth="sm">
        <DialogTitle>{dialogMode === 'edit' ? 'Измени промоција' : 'Нова промоција'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2.5} sx={{ pt: 1 }}>
            {dialogMode === 'add' ? (
              <Autocomplete
                options={products}
                value={selected}
                onChange={(_, value) => pickProduct(value)}
                getOptionLabel={(p) => p.title}
                isOptionEqualToValue={(a, b) => a.id === b.id}
                renderOption={({ key, ...props }, p) => (
                  <li key={key} {...props}>
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', width: '100%', gap: 2 }}>
                      <span>{p.title}</span>
                      <Typography component="span" variant="body2" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                        {p.sale_price != null ? 'има промоција · ' : ''}
                        {p.price} MKD
                      </Typography>
                    </Box>
                  </li>
                )}
                renderInput={(params) => <TextField {...params} label="Продукт" autoFocus />}
                noOptionsText="Нема таков продукт"
              />
            ) : (
              <Typography sx={{ fontWeight: 700 }}>{selected?.title}</Typography>
            )}

            {selected ? (
              <>
                <Typography variant="body2" color="text.secondary" sx={{ mt: '8px !important' }}>
                  Редовна цена: <strong>{hasVariants(selected) ? `од ${selected.price}` : selected.price} MKD</strong>
                  {hasVariants(selected)
                    ? '. Продуктот има опции за количина — истиот процент попуст важи за секоја опција.'
                    : ''}
                  {!selected.in_stock ? ' Продуктот е означен „нема на залиха“, па промоцијата нема да се прикаже додека не се врати на залиха.' : ''}
                </Typography>

                <Stack direction="row" spacing={2}>
                  <TextField
                    label={hasVariants(selected) ? 'Промо цена (најевтина опција)' : 'Промо цена'}
                    value={form.salePrice}
                    onChange={(e) => changeSalePrice(e.target.value.replace(/[^\d]/g, ''))}
                    slotProps={{ htmlInput: { inputMode: 'numeric' }, input: { endAdornment: 'MKD' } }}
                    fullWidth
                  />
                  <TextField
                    label="Попуст"
                    value={form.percent}
                    onChange={(e) => changePercent(e.target.value.replace(/[^\d]/g, ''))}
                    slotProps={{ htmlInput: { inputMode: 'numeric' }, input: { endAdornment: '%' } }}
                    sx={{ width: 140, flexShrink: 0 }}
                  />
                </Stack>

                <Box>
                  <TextField
                    label="Трае до"
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(e) => setForm((f) => ({ ...f, endsAt: e.target.value }))}
                    slotProps={{ inputLabel: { shrink: true } }}
                    helperText={form.endsAt ? 'Потоа сама завршува — не треба ништо да правите.' : 'Без краен рок — трае додека не ја отстраните.'}
                    fullWidth
                  />
                  <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 1 }}>
                    {[
                      ['7 дена', () => endOfDayIn(7)],
                      ['14 дена', () => endOfDayIn(14)],
                      ['30 дена', () => endOfDayIn(30)],
                      ['До крај на месецот', endOfMonth],
                    ].map(([label, make]) => (
                      <Chip
                        key={label}
                        label={label}
                        size="small"
                        variant="outlined"
                        onClick={() => setForm((f) => ({ ...f, endsAt: toLocalInputValue(make()) }))}
                      />
                    ))}
                    <Chip
                      label="Без краен рок"
                      size="small"
                      variant="outlined"
                      onClick={() => setForm((f) => ({ ...f, endsAt: '' }))}
                    />
                  </Stack>
                </Box>

                <TextField
                  select
                  label="Истакната"
                  value={form.featured}
                  onChange={(e) => setForm((f) => ({ ...f, featured: e.target.value }))}
                  helperText="Истакнатите се прикажуваат први. Почетната страница ги покажува првите две промоции."
                  fullWidth
                >
                  {FEATURED_OPTIONS.map((o) => (
                    <MenuItem key={o.value} value={o.value}>
                      {o.label}
                    </MenuItem>
                  ))}
                </TextField>

                {previewOk ? (
                  <Alert severity="info" icon={false}>
                    Купувачите ќе платат <strong>{previewSale} MKD</strong> наместо{' '}
                    <s>{selected.price} MKD</s> (−{discountPercent(selected.price, previewSale)}%)
                    {hasVariants(selected) ? ' за најевтината опција' : ''}.
                  </Alert>
                ) : null}
              </>
            ) : null}

            {formError ? <Alert severity="error">{formError}</Alert> : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setDialogMode(null)} disabled={saving} color="inherit">
            Откажи
          </Button>
          <Button onClick={save} variant="contained" disabled={saving || !selected}>
            {saving ? 'Се зачувува...' : 'Зачувај'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* ---- remove ---- */}
      <Dialog open={Boolean(removing)} onClose={() => !removeBusy && setRemoving(null)}>
        <DialogTitle>Отстрани промоција?</DialogTitle>
        <DialogContent>
          <Typography>
            „{removing?.title}“ веднаш се враќа на редовната цена од {removing?.price} MKD. Продуктот
            останува во продавницата.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setRemoving(null)} disabled={removeBusy} color="inherit">
            Откажи
          </Button>
          <Button onClick={confirmRemove} disabled={removeBusy} color="error" variant="contained">
            {removeBusy ? 'Се отстранува...' : 'Отстрани'}
          </Button>
        </DialogActions>
      </Dialog>

      <SuccessToast message={message} onClose={() => setMessage('')} />
    </Box>
  )
}

function PromoRow({ product: p, expired = false, onEdit, onRemove }) {
  const rank = featuredRank(p)
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        display: 'flex',
        gap: 2,
        alignItems: { xs: 'flex-start', sm: 'center' },
        flexDirection: { xs: 'column', sm: 'row' },
        opacity: expired ? 0.75 : 1,
      }}
    >
      <Stack direction="row" spacing={2} sx={{ flex: 1, minWidth: 0, alignItems: 'center' }}>
        {p.image_url ? (
          <Box
            component="img"
            src={p.image_url}
            alt=""
            sx={{ width: 56, height: 56, objectFit: 'cover', borderRadius: 1.5, flexShrink: 0, bgcolor: 'grey.100' }}
          />
        ) : null}
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
            <Typography sx={{ fontWeight: 700 }}>{p.title}</Typography>
            <Box
              component={Link}
              href={productPath(p.slug)}
              target="_blank"
              aria-label={`Отвори „${p.title}“ на сајтот`}
              sx={{ color: 'text.secondary', display: 'inline-flex' }}
            >
              <OpenInNewIcon sx={{ fontSize: 16 }} />
            </Box>
          </Stack>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'baseline', flexWrap: 'wrap', my: 0.25 }}>
            <Typography component="span" sx={{ fontWeight: 800, color: expired ? 'text.secondary' : 'sale.main' }}>
              {hasVariants(p) ? 'од ' : ''}
              {p.sale_price} MKD
            </Typography>
            <Typography component="span" variant="body2" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
              {p.price} MKD
            </Typography>
            <Chip
              label={`−${discountPercent(p.price, p.sale_price)}%`}
              size="small"
              sx={{ fontWeight: 700, bgcolor: expired ? 'grey.200' : 'sale.light', color: expired ? 'text.secondary' : 'sale.dark' }}
            />
          </Stack>
          <Typography variant="body2" color={expired ? 'error' : 'text.secondary'}>
            {endText(p)}
          </Typography>
          {!expired && (rank || !p.in_stock) ? (
            <Stack direction="row" spacing={1} sx={{ mt: 0.75, flexWrap: 'wrap', rowGap: 0.5 }}>
              {rank ? (
                <Chip
                  size="small"
                  color="primary"
                  variant="outlined"
                  label={rank <= 2 ? `Истакната #${rank} · на почетна` : `Истакната #${rank}`}
                />
              ) : null}
              {!p.in_stock ? (
                <Chip size="small" color="warning" label="Нема на залиха — не се прикажува" />
              ) : null}
            </Stack>
          ) : null}
        </Box>
      </Stack>

      <Stack direction="row" spacing={1} sx={{ flexShrink: 0, alignSelf: { xs: 'stretch', sm: 'center' } }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<EditIcon />}
          onClick={() => onEdit(p)}
          sx={{ textTransform: 'none', flex: { xs: 1, sm: 'none' } }}
        >
          {expired ? 'Продолжи' : 'Измени'}
        </Button>
        <Button
          variant="outlined"
          size="small"
          color="error"
          startIcon={<DeleteOutlineIcon />}
          onClick={() => onRemove(p)}
          sx={{ textTransform: 'none', flex: { xs: 1, sm: 'none' } }}
        >
          Отстрани
        </Button>
      </Stack>
    </Paper>
  )
}
