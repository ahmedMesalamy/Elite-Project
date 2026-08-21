import type { BannerAccent, BannerStyle } from '@/lib/promotions'

import { ACCENTS, BannerIcon, type BannerKind } from './banner-style'

/**
 * One offer, rendered in whichever in-page look the shop picked.
 *
 * No hooks and no server-only imports, so the same component renders inside the
 * server layout (for the site-wide banners) and inside the bag page, which is a
 * Client Component. That matters more than it sounds: the alternative is two
 * implementations of five styles each, drifting apart the first time somebody
 * adjusts a colour.
 *
 * The sixth style, `popup`, is not here. It floats out of the page flow and has
 * behaviour to own — a delay, a dismissal, a memory of that dismissal — so
 * `PromoBanners` routes it to `PromoToasts` instead, and this component never
 * receives it. The colours and icons both draw from `./banner-style`.
 */

export type PromoBannerProps = {
  /** Already localized, with its tokens filled in — render it as-is. */
  message: string
  /**
   * Style and accent rather than a whole `BannerLook`, because the announcement
   * bar renders through here too and has no placement to give — its placement
   * is "above the header", always, and is not anybody's choice.
   */
  style: BannerStyle
  accent: BannerAccent
  kind: BannerKind
  /**
   * True when the banner is being rendered inside the page container rather
   * than full-bleed above the header.
   *
   * Without it the bag page nests one gutter inside another: `<main>` already
   * insets the content, and a banner adding its own page gutter on top would
   * sit visibly narrower than the bag summary next to it.
   */
  contained?: boolean
}

/** The page's own gutter, which a full-bleed banner has to reproduce. */
const GUTTER = 'site-container'

export function PromoBanner({
  message,
  style,
  accent: accentName,
  kind,
  contained = false,
}: PromoBannerProps) {
  const accent = ACCENTS[accentName]
  // Where the banner is its own coloured band the gutter goes on the text
  // inside it; where it is a shape on the page, the gutter goes around it.
  const inner = contained ? 'px-4' : GUTTER
  const frame = contained ? '' : `${GUTTER} py-3`

  switch (style) {
    /**
     * A quiet full-width bar, the same weight as the announcement strip above
     * it. The one to reach for on a second banner, where anything louder would
     * be competing with the first.
     */
    case 'strip':
      return (
        <div className={accent.solid}>
          <p
            className={`flex items-center justify-center gap-2 py-2 text-center text-xs font-medium tracking-wide ${inner}`}
          >
            <BannerIcon kind={kind} />
            <span>{message}</span>
          </p>
        </div>
      )

    /**
     * The loud one. A wash that drifts slowly across the band, which is what
     * makes a shopper look at it twice — and which stops dead under
     * `prefers-reduced-motion` (see styles.css), leaving the gradient itself.
     */
    case 'gradient':
      return (
        <div className={`promo-drift bg-linear-to-r ${accent.gradient}`}>
          <p
            className={`flex items-center justify-center gap-2.5 py-3 text-center text-sm font-semibold sm:text-base ${inner}`}
          >
            <BannerIcon kind={kind} className="h-5 w-5 shrink-0" />
            <span>{message}</span>
          </p>
        </div>
      )

    /**
     * A contained card rather than a band — reads as a note the shop has left
     * for you rather than signage. The dashed edge is doing the work: it says
     * "coupon" without a single extra colour.
     */
    case 'card':
      return (
        <div className={frame}>
          <div
            className={`flex items-center gap-3 rounded-control border border-dashed px-4 py-3 ${accent.soft} ${accent.border}`}
          >
            {kind !== 'none' && (
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-current/10">
                <BannerIcon kind={kind} />
              </span>
            )}
            <p className="text-sm font-medium">{message}</p>
          </div>
        </div>
      )

    /**
     * A single pill floating on the page background. The lightest of the five —
     * for a shop that wants the offer present without a band across the top.
     */
    case 'ribbon':
      return (
        <div className={`text-center ${frame}`}>
          <p
            className={`inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-medium tracking-wide shadow-sm ${accent.soft} ${accent.border}`}
          >
            <BannerIcon kind={kind} className="h-3.5 w-3.5 shrink-0" />
            <span>{message}</span>
          </p>
        </div>
      )

    /**
     * The message on repeat, sliding past.
     *
     * Two identical halves scroll by exactly half the track's width and then
     * snap back, so the seam lands where the copy repeats and the loop is
     * invisible. The second half is `aria-hidden` — it is the same sentence, and
     * a screen reader should read the offer once, not four times.
     */
    case 'ticker': {
      const run = Array.from({ length: 4 }, (_, index) => (
        <span key={index} className="flex items-center gap-2 px-6">
          <BannerIcon kind={kind} />
          {message}
        </span>
      ))
      return (
        <div className={`overflow-hidden ${accent.solid}`}>
          <div className="promo-ticker flex py-2 text-xs font-medium tracking-wide whitespace-nowrap">
            <div className="promo-ticker__half flex shrink-0">{run}</div>
            <div className="promo-ticker__half flex shrink-0" aria-hidden="true">
              {run}
            </div>
          </div>
        </div>
      )
    }

    // Never reached: `PromoBanners` partitions popups off to `PromoToasts`
    // before rendering. Spelled out rather than left to a default, so adding a
    // seventh style fails the exhaustiveness check here instead of silently
    // rendering nothing.
    case 'popup':
      return null
  }
}
