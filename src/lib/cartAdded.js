/**
 * "Added to cart" popup trigger. Buttons that have no message of their own
 * (product cards, promo cards) call this after `addItem`; <CartAddedToast>
 * (mounted once in CartShell) listens and shows the popup with a link to
 * the cart. The product page has its own inline message, so it doesn't call it.
 */
export const CART_ADDED_EVENT = 'cart:added'

export function announceAdded(name, qty = 1) {
  if (typeof window === 'undefined') return
  window.dispatchEvent(new CustomEvent(CART_ADDED_EVENT, { detail: { name, qty } }))
}
