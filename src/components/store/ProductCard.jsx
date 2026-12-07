'use client'

import { useState } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Card from '@mui/material/Card'
import CardActionArea from '@mui/material/CardActionArea'
import CardContent from '@mui/material/CardContent'
// CardMedia is no longer needed because we use ProductImageZoom for the image.
// import CardMedia from '@mui/material/CardMedia'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import Button from '@mui/material/Button'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import Divider from '@mui/material/Divider'
import AddIcon from '@mui/icons-material/Add'
import RemoveIcon from '@mui/icons-material/Remove'
import ShoppingCartIcon from '@mui/icons-material/ShoppingCart'
import { announceAdded } from '@/lib/cartAdded'
import { useCart, MAX_QTY } from '@/store/CartContext'
import { discountPercent } from '@/lib/pricing'
import PriceTag from '@/components/promo/PriceTag'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'
import SpecList from './SpecList'
import ProductImg from './ProductImg'

/**
 * Single product tile on the Продавница grid.
 *
 * Owns its own local `qty` state until "Додади во кошничка" is clicked.
 * That keeps the parent grid from re-rendering on every +/- tap.
 */
export default function ProductCard({ product, priority = false }) {
  const { addItem } = useCart()
  const [qty, setQty] = useState(1)

  const dec = () => setQty((q) => Math.max(1, q - 1))
  const inc = () => setQty((q) => Math.min(MAX_QTY, q + 1))

  const onAdd = () => {
    addItem(product, qty)
    announceAdded(product.name, qty)
  }

  return (
    <Card
      elevation={0}
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        transition: 'transform 0.35s cubic-bezier(0.16, 1, 0.3, 1), box-shadow 0.35s ease',
        '&:hover': {
          transform: 'translateY(-6px)',
          boxShadow: '0 22px 40px -24px rgba(20,22,26,0.45)',
        },
        '& img': { transition: 'transform 0.6s cubic-bezier(0.16, 1, 0.3, 1)' },
        '&:hover img': { transform: 'scale(1.06)' },
        '& .MuiCardActionArea-root': { overflow: 'hidden' },
      }}
    >
        <CardActionArea
          component={Link}
          href={product.slug ? `/prodavnica/${encodeURIComponent(product.slug)}` : '#'}
          sx={{
            display: 'flex',
            flexDirection: 'column',
          }}
        >
        {/* Product image */}
        <ProductImg
          src={product.imageUrl}
          width={600}
          priority={priority}
          alt={product.name}
          sx={{
            width: '100%',
            aspectRatio: '1 / 1',
            objectFit: 'cover',
            display: 'block',
            bgcolor: 'grey.100',
          }}
        />
        {/* Second photo (e.g. the back side) cross-fades in on hover */}
        {product.hoverImageUrl ? (
          <ProductImg
            src={product.hoverImageUrl}
            width={600}
            alt=""
            className="card-hover-photo"
            sx={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              opacity: 0,
              transition: 'opacity 0.45s ease, transform 0.6s cubic-bezier(0.16, 1, 0.3, 1) !important',
              '.MuiCard-root:hover &': { opacity: 1 },
            }}
          />
        ) : null}
        {discountPercent(product.regularPrice, product.price) > 0 && (
          <Box
            className="a-shine-loop"
            sx={{
              overflow: 'hidden',
              zIndex: 1,
              position: 'absolute',
              top: 12,
              right: 12,
              px: 1.1,
              py: 0.4,
              borderRadius: 999,
              bgcolor: 'sale.main',
              color: 'sale.contrastText',
              fontWeight: 900,
              fontSize: '0.85rem',
              boxShadow: '0 6px 16px -6px rgba(242,106,27,0.6)',
            }}
          >
            −{discountPercent(product.regularPrice, product.price)}%
          </Box>
        )}
        {/* Out‑of‑stock chip stays on top of the image */}
        {!product.inStock && (
          <Chip
            label="Нема на залиха"
            color="default"
            size="small"
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              bgcolor: 'background.paper',
              fontWeight: 600,
            }}
          />
        )}
      </CardActionArea>
      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        <Typography
          variant="h6"
          component={Link}
          href={product.slug ? `/prodavnica/${encodeURIComponent(product.slug)}` : '#'}
          sx={{
            fontSize: '1.05rem',
            fontWeight: 700,
            lineHeight: 1.3,
            color: 'inherit',
            textDecoration: 'none',
            '&:hover': { color: 'primary.main' },
          }}
        >
          {product.name}
        </Typography>

        {/* Description / specs also open the product page — styled as plain
            text (no link colour or underline). */}
        <Box
          component={Link}
          href={product.slug ? `/prodavnica/${encodeURIComponent(product.slug)}` : '#'}
          tabIndex={-1}
          sx={{
            display: 'block',
            color: 'inherit',
            textDecoration: 'none',
            cursor: 'pointer',
            '& p, & li p': { transition: 'color 0.2s ease' },
            '&:hover p': { color: 'text.primary' },
          }}
        >
          {product.specs?.length ? (
            <SpecList specs={product.specs.slice(0, 3)} dense />
          ) : (
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{
                display: '-webkit-box',
                WebkitLineClamp: 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {product.description}
            </Typography>
          )}
        </Box>

        <Box sx={{ flexGrow: 1 }} />

        <PriceTag
          price={product.price}
          regularPrice={product.regularPrice}
          size="md"
          fromPrefix={product.hasVariants}
        />

        <Divider flexItem sx={{ my: 0.5 }} />

        {product.hasVariants ? (
          <Button
            component={Link}
            href={`/prodavnica/${encodeURIComponent(product.slug)}`}
            variant="contained"
            size="small"
            disabled={!product.inStock}
            endIcon={<ArrowForwardIcon />}
            sx={{ textTransform: 'none', fontWeight: 700, borderRadius: 2 }}
          >
            Избери количина
          </Button>
        ) : (
        <Stack
          direction="row"
          spacing={1}
          sx={{ alignItems: 'center', justifyContent: 'space-between' }}
        >
          <Stack direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
            <IconButton
              size="small"
              onClick={dec}
              disabled={!product.inStock}
              aria-label="Намали количина"
              sx={{
                border: '1px solid rgba(0,0,0,0.12)',
                borderRadius: 2,
              }}
            >
              <RemoveIcon fontSize="small" />
            </IconButton>
            <Typography
              sx={{
                minWidth: 28,
                textAlign: 'center',
                fontWeight: 700,
              }}
              aria-label="Количина"
            >
              {qty}
            </Typography>
            <IconButton
              size="small"
              onClick={inc}
              disabled={!product.inStock}
              aria-label="Зголеми количина"
              sx={{
                border: '1px solid rgba(0,0,0,0.12)',
                borderRadius: 2,
              }}
            >
              <AddIcon fontSize="small" />
            </IconButton>
          </Stack>

          <Button
            variant="contained"
            color="primary"
            size="small"
            startIcon={<ShoppingCartIcon />}
            onClick={onAdd}
            disabled={!product.inStock}
            sx={{
              textTransform: 'none',
              fontWeight: 700,
              borderRadius: 2,
              px: 1.5,
            }}
          >
            Додади во кошничка
          </Button>
        </Stack>
        )}
      </CardContent>
    </Card>
  );
}