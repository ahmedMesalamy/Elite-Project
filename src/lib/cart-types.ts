// Shared cart types + helpers. Pure (no 'use client') so any file can import them.

export type CartImage = { url: string; alt: string }

export type CartItem = {
  lineId: string // unique per product+size+color, e.g. "3:m:Navy"
  productId: number
  slug: string
  title: string
  price: number
  image: CartImage | null
  size: string
  color: string
  quantity: number
  maxStock: number // stock available for this exact variant
}

/** One cart line per product + size + color combination. */
export function makeLineId(productId: number, size: string, color: string): string {
  return `${productId}:${size}:${color}`
}
