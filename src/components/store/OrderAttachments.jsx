'use client'

import { useRef, useState } from 'react'
import Box from '@mui/material/Box'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Alert from '@mui/material/Alert'
import AttachFileRoundedIcon from '@mui/icons-material/AttachFileRounded'
import InsertDriveFileOutlinedIcon from '@mui/icons-material/InsertDriveFileOutlined'
import CloseRoundedIcon from '@mui/icons-material/CloseRounded'
import { MAX_ORDER_FILES, ORDER_FILE_ACCEPT, formatFileSize, orderFileProblem } from '@/lib/orderFiles'

/**
 * Checkout: an optional note and files (logo, design, text for business
 * cards …) for products printed with the customer's own content. The files
 * are uploaded when the order is placed (CartBody → lib/orderFiles).
 */
export default function OrderAttachments({ notes, onNotesChange, files, onFilesChange, disabled }) {
  const inputRef = useRef(null)
  const [problem, setProblem] = useState('')

  function addFiles(list) {
    setProblem('')
    const next = [...files]
    for (const file of list) {
      const issue = orderFileProblem(file)
      if (issue) {
        setProblem(issue)
        continue
      }
      if (next.length >= MAX_ORDER_FILES) {
        setProblem(`Најмногу ${MAX_ORDER_FILES} датотеки по нарачка.`)
        break
      }
      if (!next.some((f) => f.name === file.name && f.size === file.size)) next.push(file)
    }
    onFilesChange(next)
  }

  return (
    <Box sx={{ p: 1.75, borderRadius: 2, border: '1px dashed', borderColor: 'divider', bgcolor: 'rgba(20,22,26,0.02)' }}>
      <Typography sx={{ fontWeight: 700, fontSize: '0.95rem' }}>Ваш дизајн, лого или текст (опционално)</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25, mb: 1.25 }}>
        За производи со ваш печат: прикачете лого, дизајн или фотографија и напишете што треба да пишува.
      </Typography>

      <TextField
        label="Забелешка"
        placeholder="пр. Текст на визитката: Марко Петров, 070 111 222, marko@firma.mk"
        size="small"
        fullWidth
        multiline
        minRows={2}
        value={notes}
        onChange={(e) => onNotesChange(e.target.value)}
        disabled={disabled}
        helperText={notes.length > 900 ? `${notes.length}/1000` : undefined}
        slotProps={{ htmlInput: { maxLength: 1000 } }}
      />

      {files.length > 0 ? (
        <Stack spacing={0.75} sx={{ mt: 1.25 }}>
          {files.map((file) => (
            <Stack
              key={`${file.name}-${file.size}`}
              direction="row"
              spacing={1}
              sx={{ alignItems: 'center', px: 1.25, py: 0.5, borderRadius: 1.5, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
            >
              <InsertDriveFileOutlinedIcon fontSize="small" color="action" />
              <Typography sx={{ flex: 1, minWidth: 0, fontSize: '0.88rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {file.name}
              </Typography>
              <Typography sx={{ fontSize: '0.78rem', color: 'text.secondary', flexShrink: 0 }}>{formatFileSize(file.size)}</Typography>
              <IconButton
                size="small"
                aria-label={`Отстрани ${file.name}`}
                disabled={disabled}
                onClick={() => onFilesChange(files.filter((f) => f !== file))}
              >
                <CloseRoundedIcon fontSize="small" />
              </IconButton>
            </Stack>
          ))}
        </Stack>
      ) : null}

      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ORDER_FILE_ACCEPT}
        hidden
        onChange={(e) => {
          addFiles([...(e.target.files ?? [])])
          e.target.value = ''
        }}
      />
      <Stack direction="row" spacing={1} sx={{ alignItems: 'center', mt: 1.25, flexWrap: 'wrap', rowGap: 0.5 }}>
        <Button
          variant="outlined"
          size="small"
          startIcon={<AttachFileRoundedIcon />}
          disabled={disabled || files.length >= MAX_ORDER_FILES}
          onClick={() => inputRef.current?.click()}
          sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
        >
          Прикачи датотека
        </Button>
        <Typography variant="caption" color="text.secondary">
          Слики, PDF, AI, EPS, PSD, CDR · до 10 MB · најмногу {MAX_ORDER_FILES}
        </Typography>
      </Stack>
      {problem ? <Alert severity="warning" sx={{ mt: 1.25 }}>{problem}</Alert> : null}
    </Box>
  )
}
