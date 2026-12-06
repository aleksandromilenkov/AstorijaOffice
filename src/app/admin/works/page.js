'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import MenuItem from '@mui/material/MenuItem'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import EditIcon from '@mui/icons-material/Edit'
import DeleteIcon from '@mui/icons-material/Delete'
import AdminNav from '@/components/admin/AdminNav'
import SuccessToast from '@/components/admin/SuccessToast'
import ProductPhotosEditor, { photosFromUrls } from '@/components/admin/ProductPhotosEditor'
import ProductImg from '@/components/store/ProductImg'
import { createClient } from '@/lib/supabase/client'
import { uploadImageToCloudinary, deleteUploadedImage } from '@/lib/cloudinary'

const EMPTY = { title: '', description: '', categoryId: '', published: true, sortOrder: '0' }

/**
 * "Наши работи": photos of real printed jobs for /nashi-raboti and the
 * category pages. Each work has a title, optional text and category, and up
 * to 8 photos (the first is the main one).
 */
export default function AdminWorksPage() {
  const [form, setForm] = useState(EMPTY)
  const [photos, setPhotos] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [works, setWorks] = useState([])
  const [categories, setCategories] = useState([])
  const [saving, setSaving] = useState(false)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const load = useCallback(async () => {
    const supabase = createClient()
    const [w, c] = await Promise.all([
      supabase
        .from('works')
        .select('id,created_at,title,description,category_id,images,published,sort_order,categories(name)')
        .order('sort_order', { ascending: true })
        .order('created_at', { ascending: false }),
      supabase.from('categories').select('id,name').order('name', { ascending: true }),
    ])
    return { works: w.data ?? [], categories: c.data ?? [], error: w.error?.message ?? '' }
  }, [])

  useEffect(() => {
    let cancelled = false
    load().then((res) => {
      if (cancelled) return
      setWorks(res.works)
      setCategories(res.categories)
      if (res.error) setError(res.error)
    })
    return () => {
      cancelled = true
    }
  }, [load])

  async function refresh() {
    const res = await load()
    setWorks(res.works)
  }

  function reset() {
    setForm(EMPTY)
    setPhotos([])
    setEditingId(null)
    setProgress('')
  }

  function edit(work) {
    setEditingId(work.id)
    setForm({
      title: work.title,
      description: work.description ?? '',
      categoryId: work.category_id ?? '',
      published: work.published,
      sortOrder: String(work.sort_order ?? 0),
    })
    setPhotos(photosFromUrls(work.images))
    setError('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function save(e) {
    e.preventDefault()
    setError('')
    if (form.title.trim().length < 2) return setError('Внесете наслов (најмалку 2 знаци).')
    if (photos.length === 0) return setError('Додадете барем една фотографија.')

    setSaving(true)
    const images = []
    try {
      const pending = photos.filter((p) => p.file).length
      let done = 0
      for (const photo of photos) {
        if (photo.url) {
          images.push(photo.url)
          continue
        }
        setProgress(`Се прикачува фотографија ${done + 1} од ${pending}...`)
        const uploaded = await uploadImageToCloudinary(photo.file, { folder: 'astorija/works' })
        images.push(uploaded.url)
        done++
      }
    } catch (uploadError) {
      setSaving(false)
      setProgress('')
      return setError(uploadError.message ?? 'Прикачувањето на фотографиите не успеа.')
    }
    setPhotos(photosFromUrls(images))
    setProgress('')

    const row = {
      title: form.title.trim(),
      description: form.description.trim() || null,
      category_id: form.categoryId || null,
      images,
      published: form.published,
      sort_order: Number.parseInt(form.sortOrder, 10) || 0,
    }
    const previous = editingId ? works.find((w) => w.id === editingId)?.images ?? [] : []
    const supabase = createClient()
    const { error: saveError } = editingId
      ? await supabase.from('works').update(row).eq('id', editingId)
      : await supabase.from('works').insert(row)
    setSaving(false)
    if (saveError) return setError(saveError.message)

    for (const url of previous) if (!images.includes(url)) deleteUploadedImage(url)
    setMessage(editingId ? 'Работата е ажурирана.' : 'Работата е додадена во галеријата.')
    reset()
    refresh()
  }

  async function remove(work) {
    if (!window.confirm(`Да се избрише „${work.title}“ од галеријата?`)) return
    const { error: deleteError } = await createClient().from('works').delete().eq('id', work.id)
    if (deleteError) return setError(deleteError.message)
    for (const url of work.images) deleteUploadedImage(url)
    if (editingId === work.id) reset()
    setMessage('Работата е избришана.')
    refresh()
  }

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  return (
    <Box sx={{ maxWidth: 980, mx: 'auto', px: 3, py: 4 }}>
      <AdminNav active="/admin/works" />
      <Typography variant="h4" component="h1" sx={{ mb: 1 }}>
        {editingId ? 'Уреди работа' : 'Наши работи'}
      </Typography>
      <Typography color="text.secondary" sx={{ mb: 3 }}>
        Фотографии од отпечатени работи. Се прикажуваат на{' '}
        <Link href="/nashi-raboti" target="_blank">
          /nashi-raboti
        </Link>{' '}
        и на страницата на нивната категорија.
      </Typography>

      <Paper component="form" onSubmit={save} sx={{ p: { xs: 2.5, md: 4 }, mb: 4, display: 'grid', gap: 2 }}>
        <TextField label="Наслов *" value={form.title} onChange={set('title')} placeholder="пр. Маички за ФК Свети Николе" slotProps={{ htmlInput: { maxLength: 120 } }} />
        <TextField label="Опис (опционално)" value={form.description} onChange={set('description')} multiline minRows={2} placeholder="пр. 40 маички, сито печат во две бои" slotProps={{ htmlInput: { maxLength: 600 } }} />
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
          <TextField select label="Категорија" value={form.categoryId} onChange={set('categoryId')} fullWidth>
            <MenuItem value="">Без категорија</MenuItem>
            {categories.map((c) => (
              <MenuItem key={c.id} value={c.id}>
                {c.name}
              </MenuItem>
            ))}
          </TextField>
          <TextField label="Редослед" type="number" value={form.sortOrder} onChange={set('sortOrder')} helperText="Помал број = порано во галеријата" sx={{ minWidth: 180 }} />
        </Stack>
        <ProductPhotosEditor photos={photos} onChange={setPhotos} disabled={saving} />
        {progress ? <Typography variant="body2" color="text.secondary">{progress}</Typography> : null}
        <FormControlLabel control={<Checkbox checked={form.published} onChange={set('published')} />} label="Прикажи на страницата" />
        {error ? <Alert severity="error">{error}</Alert> : null}
        <Stack direction="row" spacing={2}>
          <Button type="submit" variant="contained" disabled={saving}>
            {saving ? 'Се зачувува...' : editingId ? 'Зачувај промени' : 'Додај во галеријата'}
          </Button>
          {editingId ? (
            <Button variant="outlined" color="inherit" onClick={reset}>
              Откажи
            </Button>
          ) : null}
        </Stack>
      </Paper>
      <SuccessToast message={message} onClose={() => setMessage('')} />

      <Typography variant="h6" sx={{ mb: 2 }}>
        Во галеријата ({works.length})
      </Typography>
      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', sm: 'repeat(2, 1fr)', md: 'repeat(3, 1fr)' } }}>
        {works.map((w) => (
          <Paper key={w.id} variant="outlined" sx={{ overflow: 'hidden', borderRadius: 3, opacity: w.published ? 1 : 0.55 }}>
            <ProductImg src={w.images[0]} alt={w.title} width={500} sx={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} />
            <Box sx={{ p: 1.5 }}>
              <Typography sx={{ fontWeight: 700 }}>{w.title}</Typography>
              <Stack direction="row" spacing={0.75} sx={{ mt: 0.75, alignItems: 'center', flexWrap: 'wrap', rowGap: 0.5 }}>
                {w.categories?.name ? <Chip size="small" label={w.categories.name} /> : null}
                {!w.published ? <Chip size="small" label="Скриено" /> : null}
                <Typography variant="caption" color="text.secondary">{w.images.length} фото</Typography>
                <Box sx={{ flexGrow: 1 }} />
                <IconButton size="small" aria-label="Уреди" onClick={() => edit(w)}>
                  <EditIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" aria-label="Избриши" onClick={() => remove(w)}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Stack>
            </Box>
          </Paper>
        ))}
      </Box>
    </Box>
  )
}
