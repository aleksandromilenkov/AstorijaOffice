import ShopSkeleton from '@/components/store/ShopSkeleton'

// The shop's own layout with placeholder cards, so it feels open at once.
// It lives in the (lista) group — which doesn't change the address — so it
// covers only /prodavnica, not the product pages (/prodavnica/[slug]).
export default function Loading() {
  return <ShopSkeleton />
}
