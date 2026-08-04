import type { Product } from '@/payload-types'

export type ResolvedImage = {
  url: string
  alt: string
  width?: number
  height?: number
}

/**
 * A product image is either a full Media object (when the query used depth >= 1)
 * or just its numeric id (depth 0). This narrows it to a usable image, or null.
 */
export function resolveImage(
  image: Product['images'][number] | undefined | null,
  fallbackAlt = '',
): ResolvedImage | null {
  if (image && typeof image === 'object' && typeof image.url === 'string') {
    return {
      url: image.url,
      alt: image.alt || fallbackAlt,
      width: image.width ?? undefined,
      height: image.height ?? undefined,
    }
  }
  return null
}

/** All resolvable images for a product, in order. */
export function getProductImages(product: Product): ResolvedImage[] {
  return (product.images ?? [])
    .map((image) => resolveImage(image, product.title))
    .filter((image): image is ResolvedImage => image !== null)
}

/** The product's main (first) image, or null. */
export function getFirstImage(product: Product): ResolvedImage | null {
  return getProductImages(product)[0] ?? null
}
