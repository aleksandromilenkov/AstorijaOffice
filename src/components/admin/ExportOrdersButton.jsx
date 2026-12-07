'use client'

import { useState } from 'react'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Alert from '@mui/material/Alert'
import Typography from '@mui/material/Typography'
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined'
import { createClient } from '@/lib/supabase/client'
import { STATUS_KEYS, statusLabel } from '@/lib/orderStatus'
import { getOrderLines } from '@/lib/orderLines'

const PAGE = 1000
const pad = (n) => String(n).padStart(2, '0')
const isoDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** One CSV cell: quoted when it contains the separator, quotes or line breaks. */
function cell(value) {
  const s = value == null ? '' : String(value)
  return /[;"\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/**
 * "Извези во Excel": orders in a date range (and status) as a CSV file that
 * Excel opens directly — UTF-8 with BOM (Cyrillic), ";" between columns
 * (Excel's separator for Macedonian/European settings), one row per order.
 */
export default function ExportOrdersButton() {
  const today = new Date()
  const monthAgo = new Date(today)
  monthAgo.setDate(today.getDate() - 30)

  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(isoDay(monthAgo))
  const [to, setTo] = useState(isoDay(today))
  const [status, setStatus] = useState('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function exportCsv() {
    setError('')
    setBusy(true)
    try {
      const supabase = createClient()
      const rows = []
      for (let start = 0; ; start += PAGE) {
        let q = supabase
          .from('orders')
          .select('id,created_at,status,shipping_name,shipping_phone,shipping_city,shipping_address,shipping_fee,total_amount,notes,attachments,order_items(product_name,variant_label,quantity,unit_price,line_total)')
          .gte('created_at', new Date(`${from}T00:00:00`).toISOString())
          .lte('created_at', new Date(`${to}T23:59:59.999`).toISOString())
          .order('created_at', { ascending: true })
          .range(start, start + PAGE - 1)
        if (status !== 'all') q = q.eq('status', status)
        const { data, error: fetchError } = await q
        if (fetchError) throw new Error(fetchError.message)
        rows.push(...(data ?? []))
        if (!data || data.length < PAGE) break
      }
      if (rows.length === 0) {
        setError('Нема нарачки за избраниот период.')
        return
      }

      const header = ['Број', 'Датум', 'Време', 'Статус', 'Име', 'Телефон', 'Град', 'Адреса', 'Производи', 'Количина (вкупно)', 'Достава (ден.)', 'Вкупно (ден.)', 'Забелешка', 'Датотеки']
      const lines = rows.map((o) => {
        const d = new Date(o.created_at)
        const items = getOrderLines(o)
        const products = items
          .map((it) => `${it.product_name}${it.variant_label ? ` (${it.variant_label})` : ''} × ${it.quantity}`)
          .join(', ')
        const qty = items.reduce((s, it) => s + (Number(it.quantity) || 0), 0)
        return [
          o.id.slice(0, 8).toUpperCase(),
          `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`,
          `${pad(d.getHours())}:${pad(d.getMinutes())}`,
          statusLabel(o.status),
          o.shipping_name,
          o.shipping_phone,
          o.shipping_city,
          o.shipping_address,
          products,
          qty,
          o.shipping_fee ?? 0,
          o.total_amount,
          o.notes ?? '',
          o.attachments?.length ?? 0,
        ]
          .map(cell)
          .join(';')
      })

      const csv = `﻿${[header.map(cell).join(';'), ...lines].join('\r\n')}\r\n`
      const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
      const a = document.createElement('a')
      a.href = url
      a.download = `narachki_${from}_${to}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 1000)
      setOpen(false)
    } catch (e) {
      setError(e.message ?? 'Извозот не успеа.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <>
      <Button variant="outlined" startIcon={<FileDownloadOutlinedIcon />} onClick={() => setOpen(true)} sx={{ textTransform: 'none', fontWeight: 700, flexShrink: 0 }}>
        Извези во Excel
      </Button>
      <Dialog open={open} onClose={() => !busy && setOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle sx={{ fontWeight: 800 }}>Извези нарачки</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <Stack direction="row" spacing={1.5}>
              <TextField label="Од" type="date" value={from} onChange={(e) => setFrom(e.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
              <TextField label="До" type="date" value={to} onChange={(e) => setTo(e.target.value)} fullWidth slotProps={{ inputLabel: { shrink: true } }} />
            </Stack>
            <TextField select label="Статус" value={status} onChange={(e) => setStatus(e.target.value)} slotProps={{ select: { native: true } }}>
              <option value="all">Сите</option>
              {STATUS_KEYS.map((s) => (
                <option key={s} value={s}>
                  {statusLabel(s)}
                </option>
              ))}
            </TextField>
            <Typography variant="body2" color="text.secondary">
              Датотека што се отвора во Excel: една нарачка по ред, со производите, доставата и вкупниот износ.
            </Typography>
            {error ? <Alert severity="info">{error}</Alert> : null}
          </Stack>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={() => setOpen(false)} disabled={busy} color="inherit">
            Откажи
          </Button>
          <Button variant="contained" onClick={exportCsv} disabled={busy || !from || !to}>
            {busy ? 'Се подготвува…' : 'Преземи'}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
