'use client'

import Box from '@mui/material/Box'
import InputBase from '@mui/material/InputBase'
import IconButton from '@mui/material/IconButton'
import SearchIcon from '@mui/icons-material/Search'

/** Store search on the 404 page — a plain form, so it works even before JavaScript loads. */
export default function NotFoundSearch() {
  return (
    <Box
      component="form"
      action="/prodavnica"
      method="get"
      role="search"
      sx={{
        display: 'flex',
        alignItems: 'center',
        pl: 2.5,
        pr: 0.5,
        py: 0.5,
        borderRadius: 999,
        border: '1.5px solid',
        borderColor: 'divider',
        bgcolor: 'background.paper',
        '&:focus-within': { borderColor: 'primary.main' },
      }}
    >
      <InputBase name="q" placeholder="Пребарај производи…" inputProps={{ 'aria-label': 'Пребарај производи' }} sx={{ flex: 1 }} />
      <IconButton type="submit" aria-label="Пребарај" sx={{ color: 'primary.main' }}>
        <SearchIcon />
      </IconButton>
    </Box>
  )
}
