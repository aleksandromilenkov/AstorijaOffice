import { effectivePrice, variantPrice } from '@/lib/pricing'

/** Columns a product card needs — select these from `products`. */
export const PRODUCT_CARD_COLUMNS =
  'id,title,slug,description,image_url,images,price,sale_price,sale_ends_at,category_id,in_stock,created_at,specs,meta,product_variants(id,price)'

/**
 * A `products` row → the props ProductCard expects. With quantity options
 * the card shows the cheapest option ("од ... ден."). `categorySlug` is the
 * product's category key (used by the store's category filter).
 */
export function toCardProduct(product, categorySlug = 'all') {
  const options = product.product_variants ?? []
  const regular = options.length ? Math.min(...options.map((v) => v.price)) : product.price
  const current = options.length ? variantPrice(product, regular) : effectivePrice(product)
  return {
    id: product.id,
    name: product.title,
    slug: product.slug,
    description: product.description ?? '',
    specs: product.specs ?? [],
    hasVariants: options.length > 0,
    price: current,
    regularPrice: regular,
    imageUrl: product.image_url,
    hoverImageUrl: product.images?.[1] ?? null,
    inStock: product.in_stock ?? true,
    category: categorySlug,
    createdAt: product.created_at,
    // Delivery rule when the product isn't always delivered free
    // ({ group, free_from, fee, label }, see lib/pricing deliveryFee)
    delivery: product.meta?.delivery ?? null,
  }
}
