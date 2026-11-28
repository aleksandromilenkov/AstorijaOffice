'use client'

import { memo, useMemo, useState } from 'react'
import Link from 'next/link'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import TextField from '@mui/material/TextField'
import Paper from '@mui/material/Paper'
import Typography from '@mui/material/Typography'
import MenuItem from '@mui/material/MenuItem'
import Stack from '@mui/material/Stack'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Select from '@mui/material/Select'
import IconButton from '@mui/material/IconButton'
import DeleteIcon from '@mui/icons-material/Delete'
import EditIcon from '@mui/icons-material/Edit'

/**
 * "Постоечки продукти" on the admin products page: search, category filter
 * and the list with edit / delete buttons.
 *
 * Kept apart from the product form and wrapped in `memo`, so typing in the
 * form does not redraw every product row. It only re-renders when the
 * products, the categories or its own search/filter change. `onEdit` and
 * `onDelete` must therefore be stable functions.
 */
function AdminProductList({ products, categories, onEdit, onDelete }) {
  const [search, setSearch] = useState('')
  const [filterCategoryId, setFilterCategoryId] = useState('')

  const categoryName = useMemo(
    () => new Map(categories.map((category) => [category.id, category.name])),
    [categories],
  )

  const filteredProducts = useMemo(() => {
    const term = search.trim().toLowerCase()
    return products.filter((product) => {
      if (filterCategoryId && product.category_id !== filterCategoryId) return false
      if (!term) return true
      return [product.title, product.slug, product.description, categoryName.get(product.category_id)]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [products, search, filterCategoryId, categoryName])

  return (
    <Paper sx={{ p: 4 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2, mb: 3 }}>
        <Typography variant="h6">Постоечки продукти</Typography>
        <Button component={Link} href="/admin/categories" variant="outlined">
          Нова категорија
        </Button>
      </Box>

      <Box sx={{ display: 'grid', gap: 2, mb: 3, gridTemplateColumns: { xs: '1fr', md: '1fr 260px' } }}>
        <TextField
          label="Пребаруване на продукти"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Име, slug, опис или категорија"
          fullWidth
        />
        <FormControl fullWidth>
          <InputLabel id="filter-category-label">Филтрирај по категорија</InputLabel>
          <Select
            labelId="filter-category-label"
            label="Филтрирај по категорија"
            value={filterCategoryId}
            onChange={(event) => setFilterCategoryId(event.target.value)}
          >
            <MenuItem value="">Сите категории</MenuItem>
            {categories.map((category) => (
              <MenuItem key={category.id} value={category.id}>
                {category.name}
              </MenuItem>
            ))}
          </Select>
        </FormControl>
      </Box>

      {filteredProducts.length === 0 ? (
        <Typography>Не се пронајдени продукти за одбраните критериуми.</Typography>
      ) : (
        <Stack spacing={1}>
          {filteredProducts.map((product) => (
            <Paper
              key={product.id}
              sx={{ p: 2, display: 'flex', justifyContent: 'space-between', gap: 2, flexWrap: 'wrap' }}
            >
              <Box>
                <Typography sx={{ fontWeight: 700 }}>{product.title}</Typography>
                <Typography color="text.secondary" sx={{ fontSize: 14 }}>
                  {categoryName.get(product.category_id) || 'Без категорија'}
                </Typography>
              </Box>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography>
                    {product.sale_price != null ? (
                      <>
                        <Box component="span" sx={{ color: 'sale.main', fontWeight: 800 }}>
                          {product.sale_price} MKD
                        </Box>{' '}
                        <Box component="del" sx={{ color: 'text.disabled' }}>
                          {product.price}
                        </Box>
                      </>
                    ) : (
                      <>{product.price} MKD</>
                    )}
                  </Typography>
                  <Typography color="text.secondary" sx={{ fontSize: 12 }}>
                    {product.in_stock ? 'На залиха' : 'Нема на залиха'}
                  </Typography>
                </Box>
                <IconButton onClick={() => onEdit(product)} aria-label="Уреди" size="small">
                  <EditIcon fontSize="small" />
                </IconButton>
                <IconButton onClick={() => onDelete(product)} aria-label="Избриши" size="small">
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Box>
            </Paper>
          ))}
        </Stack>
      )}
    </Paper>
  )
}

export default memo(AdminProductList)
