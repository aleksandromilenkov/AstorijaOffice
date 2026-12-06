'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import RateReviewOutlinedIcon from '@mui/icons-material/RateReviewOutlined'
import ReviewForm from './ReviewForm'

/** "Оставете мислење" button that opens the review form in place. */
export default function ReviewFormToggle({ productId = null, productTitle = null, label = 'Оставете мислење' }) {
  const [open, setOpen] = useState(false)
  if (open) {
    return (
      <Box sx={{ maxWidth: 720 }}>
        <ReviewForm productId={productId} productTitle={productTitle} />
      </Box>
    )
  }
  return (
    <Button
      variant="outlined"
      startIcon={<RateReviewOutlinedIcon />}
      onClick={() => setOpen(true)}
      sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
    >
      {label}
    </Button>
  )
}
