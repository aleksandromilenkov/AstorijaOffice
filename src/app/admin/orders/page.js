'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import Alert from '@mui/material/Alert'
import AdminNav from '@/components/admin/AdminNav'
import ExportOrdersButton from '@/components/admin/ExportOrdersButton'
import { STATUS_KEYS, statusColor, statusLabel } from '@/lib/orderStatus'
import { formatPrice } from '@/lib/formatPrice'
import { createClient } from '@/lib/supabase/client'
import { getOrderLines } from '@/lib/orderLines'

// Orders are loaded newest first, PAGE_SIZE at a time ("Вчитај уште").
const PAGE_SIZE = 100
const ORDER_COLUMNS =
  'id,created_at,status,shipping_name,shipping_phone,shipping_city,shipping_address,total_amount,notes,attachments,order_items(product_name,quantity)'

export default function AdminOrdersPage() {
  const supabase = createClient()
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [hasMore, setHasMore] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function loadOrders() {
      setLoading(true)
      setError('')

      const { data, error: fetchError } = await supabase
        .from('orders')
        .select(ORDER_COLUMNS)
        .order('created_at', { ascending: false })
        .range(0, PAGE_SIZE - 1)

      if (cancelled) return

      if (fetchError) {
        setError(fetchError.message)
        setOrders([])
      } else {
        setOrders(data ?? [])
        setHasMore((data ?? []).length === PAGE_SIZE)
      }
      setLoading(false)
    }

    loadOrders()
    return () => {
      cancelled = true
    }
  }, [supabase])

  async function loadMore() {
    setLoadingMore(true)
    const from = orders.length
    const { data, error: fetchError } = await supabase
      .from('orders')
      .select(ORDER_COLUMNS)
      .order('created_at', { ascending: false })
      .range(from, from + PAGE_SIZE - 1)
    if (fetchError) {
      setError(fetchError.message)
    } else {
      // Skip any order already shown (a new order can shift the pages)
      setOrders((list) => {
        const seen = new Set(list.map((o) => o.id))
        return [...list, ...(data ?? []).filter((o) => !seen.has(o.id))]
      })
      setHasMore((data ?? []).length === PAGE_SIZE)
    }
    setLoadingMore(false)
  }

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) {
        return false
      }
      if (!term) return true
      const lineItems = getOrderLines(order)
      const haystack = [
        order.id,
        order.shipping_name,
        order.shipping_phone,
        order.shipping_city,
        order.shipping_address,
        ...lineItems.map((it) => it.product_name),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(term)
    })
  }, [orders, search, statusFilter])

  // Every status, in workflow order, with how many orders are in it.
  const statusCounts = useMemo(() => {
    const counts = {}
    for (const o of orders) counts[o.status] = (counts[o.status] ?? 0) + 1
    return counts
  }, [orders])

  return (
    <Box sx={{ maxWidth: 1180, mx: 'auto', px: 3, py: 4 }}>
      <AdminNav active="/admin/orders" />

      <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', gap: 2, flexWrap: 'wrap', mb: 2 }}>
        <Typography variant="h4" component="h1">
          Нарачки
        </Typography>
        <ExportOrdersButton />
      </Stack>

      <Paper sx={{ p: 3, mb: 3 }}>
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          spacing={2}
          sx={{ alignItems: { md: 'center' } }}
        >
          <TextField
            label="Пребарување"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Име, телефон, град или производ"
            fullWidth
          />
          <TextField
            select
            label="Статус"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            sx={{ minWidth: { md: 200 } }}
            slotProps={{ select: { native: true } }}
          >
            <option value="all">Сите</option>
            {STATUS_KEYS.map((status) => (
              <option key={status} value={status}>
                {statusLabel(status)} ({statusCounts[status] ?? 0})
              </option>
            ))}
          </TextField>
        </Stack>
      </Paper>

      {error ? (
        <Alert severity="error" sx={{ mb: 3 }}>
          Не може да се вчитаат нарачките: {error}
        </Alert>
      ) : null}

      <TableContainer component={Paper}>
        <Table size="medium">
          <TableHead>
            <TableRow>
              <TableCell sx={{ fontWeight: 700 }}>Број</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Дата</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Клиент</TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Град</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">
                Вкупно
              </TableCell>
              <TableCell sx={{ fontWeight: 700 }}>Статус</TableCell>
              <TableCell sx={{ fontWeight: 700 }} align="right">
                Акции
              </TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7}>Се вчитува...</TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7}>
                  Нема нарачки за одбраните критериуми.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((order) => {
                const itemCount = getOrderLines(order).reduce(
                  (sum, it) => sum + (Number(it.quantity) || 0),
                  0,
                )
                return (
                  <TableRow key={order.id} hover>
                    <TableCell sx={{ fontFamily: 'monospace' }}>
                      {order.id.slice(0, 8).toUpperCase()}
                    </TableCell>
                    <TableCell>
                      {new Date(order.created_at).toLocaleString('mk-MK', {
                        dateStyle: 'short',
                        timeStyle: 'short',
                      })}
                    </TableCell>
                    <TableCell>
                      <Typography sx={{ fontWeight: 600 }}>
                        {order.shipping_name}
                        {/* The customer sent a note or design files */}
                        {order.attachments?.length || order.notes ? (
                          <Box
                            component="span"
                            title={order.attachments?.length ? `${order.attachments.length} прикачени датотеки` : 'Има забелешка'}
                            sx={{ ml: 0.75, fontSize: '0.85rem', color: 'primary.main', fontWeight: 700 }}
                          >
                            📎{order.attachments?.length ? ` ${order.attachments.length}` : ''}
                          </Box>
                        ) : null}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {order.shipping_phone}
                      </Typography>
                    </TableCell>
                    <TableCell>{order.shipping_city}</TableCell>
                    <TableCell align="right" sx={{ fontWeight: 700 }}>
                      {formatPrice(order.total_amount)}
                      {itemCount > 0 ? (
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          sx={{ display: 'block' }}
                        >
                          {itemCount} {itemCount === 1 ? 'производ' : 'производи'}
                        </Typography>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <Chip
                        label={statusLabel(order.status)}
                        color={statusColor(order.status)}
                        size="small"
                        sx={{ fontWeight: 600 }}
                      />
                    </TableCell>
                    <TableCell align="right">
                      <Button
                        component={Link}
                        href={`/admin/orders/${order.id}`}
                        size="small"
                        variant="outlined"
                      >
                        Отвори
                      </Button>
                    </TableCell>
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>

      {!loading ? (
        <Stack spacing={1} sx={{ alignItems: 'center', mt: 3 }}>
          <Typography variant="body2" color="text.secondary">
            Вчитани {orders.length} нарачки
            {hasMore ? ' — пребарувањето и бројките по статус важат за вчитаните.' : ' (сите).'}
          </Typography>
          {hasMore ? (
            <Button variant="outlined" onClick={loadMore} disabled={loadingMore}>
              {loadingMore ? 'Се вчитува...' : `Вчитај уште ${PAGE_SIZE}`}
            </Button>
          ) : null}
        </Stack>
      ) : null}
    </Box>
  )
}