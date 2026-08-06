import Image from 'next/image'

import type { ResolvedImage } from '@/lib/media'

/**
 * Each slot's logo height paired with the type size of the wordmark that stands
 * in for it, so the two stay visually matched whether or not a logo exists.
 *
 * The header grew from 32px to 40px (and 44 from `sm`): at 32 the logo was
 * shorter than the icon buttons beside it and read as one more control in the
 * row rather than as the mark the row belongs to.
 */
const SIZES = {
  header: { image: 'h-10 sm:h-11', text: 'text-2xl sm:text-3xl', height: 44 },
  footer: { image: 'h-8', text: 'text-xl', height: 32 },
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
  withBrandName = false,
  priority = false,
}: {
  logo: ResolvedImage | null
  brand: string
  size: keyof typeof SIZES
  /**
   * Print the brand name beside the logo image.
   *
   * Off by default, and deliberately a choice rather than a rule: a logo that
   * already spells the name out would otherwise say it twice, and a logo that
   * is only a symbol would leave the shop unnamed. Site Settings asks, since
   * only whoever uploaded the file knows which kind it is.
   */
  withBrandName?: boolean
  /** Set on the header copy only — the footer is below the fold. */
  priority?: boolean
}) {
  const { image, text, height } = SIZES[size]

  const wordmark = (
    <span
      className={`font-serif leading-none tracking-tight text-stone-900 dark:text-stone-100 ${text}`}
    >
      {brand}
    </span>
  )

  if (!logo) return wordmark

  const picture = (
    <Image
      src={logo.url}
      alt={withBrandName ? '' : logo.alt}
      // Payload records the intrinsic size on upload; the fallback ratio only
      // matters for formats it can't probe, such as SVG.
      width={logo.width ?? height * 4}
      height={logo.height ?? height}
      unoptimized={logo.isVector}
      priority={priority}
      className={`w-auto object-contain ${image}`}
    />
  )

  // With the name printed beside it the image becomes decoration — `alt=""`
  // above — because the link would otherwise announce the brand twice over.
  return withBrandName ? (
    <span className="flex items-center gap-2.5">
      {picture}
      {wordmark}
    </span>
  ) : (
    picture
  )
}
