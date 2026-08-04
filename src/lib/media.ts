import type { Product } from '@/payload-types'
import { SERVER_URL } from '@/lib/server-url'

const SERVER_ORIGIN = SERVER_URL.replace(/\/+$/, '')

/**
 * Turns a media URL into something `next/image` will accept.
 *
 * Payload builds media URLs against its `serverURL`, so they arrive absolute
 * (`http://localhost:3000/api/media/file/x.png`). next/image treats any
 * absolute URL as remote and rejects it unless the host is listed in
 * `images.remotePatterns` — which would mean re-listing every environment's
 * domain. Stripping our own origin keeps the src a same-origin path, covered
 * by the `localPatterns` entry in next.config.ts. URLs on any other host (a
 * CDN or S3 bucket, later) are left untouched and would need remotePatterns.
 */
export function toMediaSrc(url: string): string {
  return url.startsWith(`${SERVER_ORIGIN}/`) ? url.slice(SERVER_ORIGIN.length) : url
}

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
      url: toMediaSrc(image.url),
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
