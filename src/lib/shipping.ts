/**
 * The shipping rule the storefront has always advertised.
 *
 * "Free shipping on orders over $75" appears in the announcement bar and under
 * every add-to-bag button, but nothing implemented it — checkout charged
 * nothing at any value, so the threshold was decoration and the cart's
 * "calculated at checkout" line never resolved to anything. These constants are
 * the single source for the promise, so the copy, the cart summary and the
 * Stripe session cannot drift apart again.
 */

/**
 * Where the shop delivers.
 *
 * Stripe requires an explicit list before it will collect an address, and it
 * refuses checkout for anywhere not named here — so this is a real business
 * decision, not a default to leave alone. It starts at Egypt because that is
 * what the storefront copy quotes prices in; add ISO 3166-1 alpha-2 codes as
 * the shop starts shipping further.
 */
export const SHIPPING_COUNTRIES = ['EG']

/** Order value at or above which delivery costs nothing. */
export const FREE_SHIPPING_THRESHOLD = 75

/** Flat delivery fee below the threshold. */
export const SHIPPING_FLAT_RATE = 8

/** What delivery costs for a given goods subtotal. */
export function shippingFor(subtotal: number): number {
  return subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : SHIPPING_FLAT_RATE
}

/** How much more the shopper must add to qualify, or 0 once they have. */
export function amountToFreeShipping(subtotal: number): number {
  return Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal)
}
