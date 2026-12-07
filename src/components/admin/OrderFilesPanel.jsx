'use client'

import { useEffect, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Alert from '@mui/material/Alert'
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined'
import { createClient } from '@/lib/supabase/client'
import { formatFileSize } from '@/lib/orderFiles'

const IMAGE = /\.(jpe?g|png|webp|gif|svg)$/i

/**
 * Admin order page: the customer's note and attached files. Files are in the
 * private "order-files" bucket; links are signed for an hour (admins only).
 */
export default function OrderFilesPanel({ notes, attachments = [] }) {
  const [links, setLinks] = useState({})
  const [error, setError] = useState('')

  useEffect(() => {
    if (!attachments.length) return undefined
    let cancelled = false
    const storage = createClient().storage.from('order-files')
    Promise.all(
      attachments.map(async (f) => {
        const [view, download] = await Promise.all([
          storage.createSignedUrl(f.path, 3600),
          // download: true → saved under the stored Latin name (logo-firma.png);
          // a Cyrillic name here would get encoded twice.
          storage.createSignedUrl(f.path, 3600, { download: true }),
        ])
        return [f.path, { view: view.data?.signedUrl, download: download.data?.signedUrl, failed: Boolean(view.error) }]
      }),
    ).then((entries) => {
      if (cancelled) return
      setLinks(Object.fromEntries(entries))
      if (entries.some(([, l]) => l.failed)) setError('Некои датотеки не може да се отворат.')
    })
    return () => {
      cancelled = true
    }
  }, [attachments])

  if (!notes && !attachments.length) return null

  return (
    <Paper sx={{ p: 3, border: '2px solid', borderColor: 'primary.main' }}>
      <Typography variant="h6" sx={{ fontWeight: 800, mb: 1.5 }}>
        Забелешка и датотеки од клиентот
      </Typography>
      {notes ? (
        <Typography sx={{ whiteSpace: 'pre-line', p: 1.5, borderRadius: 2, bgcolor: 'rgba(215,31,43,0.05)', mb: attachments.length ? 2 : 0 }}>
          {notes}
        </Typography>
      ) : null}
      {error ? <Alert severity="warning" sx={{ mb: 1.5 }}>{error}</Alert> : null}
      <Stack spacing={1.25}>
        {attachments.map((f) => {
          const l = links[f.path] ?? {}
          return (
            <Stack key={f.path} direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  flexShrink: 0,
                  borderRadius: 1.5,
                  overflow: 'hidden',
                  bgcolor: 'grey.100',
                  display: 'grid',
                  placeItems: 'center',
                }}
              >
                {IMAGE.test(f.path) && l.view ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={l.view} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                  <InsertDriveFileOutlinedIcon color="action" />
                )}
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography sx={{ fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name || f.path.split('/').pop()}</Typography>
                <Typography variant="caption" color="text.secondary">{formatFileSize(f.size)}</Typography>
              </Box>
              <Button size="small" href={l.view} target="_blank" rel="noopener" disabled={!l.view} sx={{ textTransform: 'none' }}>
                Отвори
              </Button>
              <Button size="small" variant="contained" href={l.download} disabled={!l.download} sx={{ textTransform: 'none' }}>
                Преземи
              </Button>
            </Stack>
          )
        })}
      </Stack>
    </Paper>
  )
}
