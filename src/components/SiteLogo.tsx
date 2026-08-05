import Image from 'next/image'

import type { ResolvedImage } from '@/lib/media'

/**
 * Each slot's logo height paired with the type size of the wordmark that stands
 * in for it, so the two stay visually matched whether or not a logo exists.
 */
const SIZES = {
  header: { image: 'h-8', text: 'text-2xl', height: 32 },
  footer: { image: 'h-7', text: 'text-xl', height: 28 },
} as const

/**
 * The logo uploaded in Site Settings, or the brand name when there is none.
 *
 * The image is rendered at a fixed height and lets its width follow the file's
 * own aspect ratio, so any reasonably shaped upload sits correctly without the
 * editor having to resize it first.
 */
export function SiteLogo({
  logo,
  brand,
  size,
  priority = false,
}: {
  logo: ResolvedImage | null
  brand: string
  size: keyof typeof SIZES
  /** Set on the header copy only — the footer is below the fold. */
  priority?: boolean
}) {
  const { image, text, height } = SIZES[size]

  if (!logo) {
    return (
      <span
        className={`font-serif leading-none tracking-tight text-stone-900 dark:text-stone-100 ${text}`}
      >
        {brand}
      </span>
    )
  }

  return (
    <Image
      src={logo.url}
      alt={logo.alt}
      // Payload records the intrinsic size on upload; the fallback ratio only
      // matters for formats it can't probe, such as SVG.
      width={logo.width ?? height * 4}
      height={logo.height ?? height}
      unoptimized={logo.isVector}
      priority={priority}
      className={`w-auto object-contain ${image}`}
    />
  )
}
