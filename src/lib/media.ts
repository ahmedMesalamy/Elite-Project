import type { Media, Product } from '@/payload-types'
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
  /**
   * True for SVG uploads. next/image refuses to run SVG through its optimizer
   * unless `dangerouslyAllowSVG` is set globally, so callers pass this straight
   * to the `unoptimized` prop: the file is emitted as a plain <img src>, which
   * never executes scripts embedded in an SVG. Vector art needs no resizing
   * anyway, so nothing is lost.
   */
  isVector?: boolean
  /**
   * The file's own name, as stored on disk under `media/`.
   *
   * Only the tab-icon route uses this, and only because it has to read the
   * bytes rather than link to them: that route is prerendered at build time,
   * when nothing is listening on the server's own URL to answer a request for
   * `/api/media/file/...`. Everything rendering into a browser wants `url`.
   */
  filename?: string
  mimeType?: string
}

/**
 * An upload field holds either a full Media object (when the query used
 * depth >= 1) or just its numeric id (depth 0), and may be empty. This narrows
 * whichever it is to a usable image, or null.
 */
export function resolveImage(
  image: Media | number | undefined | null,
  fallbackAlt = '',
): ResolvedImage | null {
  if (image && typeof image === 'object' && typeof image.url === 'string') {
    return {
      url: toMediaSrc(image.url),
      alt: image.alt || fallbackAlt,
      width: image.width ?? undefined,
      height: image.height ?? undefined,
      isVector: image.mimeType === 'image/svg+xml',
      filename: image.filename ?? undefined,
      mimeType: image.mimeType ?? undefined,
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
