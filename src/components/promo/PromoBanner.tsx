import type { BannerAccent, BannerLook } from '@/lib/promotions'

/**
 * One offer, rendered in whichever of the five looks the shop picked.
 *
 * No hooks and no server-only imports, so the same component renders inside the
 * server layout (for the site-wide banners) and inside the bag page, which is a
 * Client Component. That matters more than it sounds: the alternative is two
 * implementations of five styles each, drifting apart the first time somebody
 * adjusts a colour.
 *
 * Every class string below is written out in full rather than assembled from
 * fragments — Tailwind scans source text for class names, and a template
 * literal like `bg-${accent}-500` produces a class that exists nowhere in the
 * generated stylesheet and silently renders as no colour at all.
 */

/** The one icon each offer carries, so the two are told apart at a glance. */
type BannerKind = 'gift' | 'delivery'

type AccentClasses = {
  /** Filled, maximum contrast — carries a bar on its own. */
  solid: string
  /** Tinted surface with accent-coloured text, for shapes that sit on the page. */
  soft: string
  /** The edge that goes with `soft`. */
  border: string
  /** The two-to-three stop wash behind the `gradient` style. */
  gradient: string
}

const ACCENTS: Record<BannerAccent, AccentClasses> = {
  amber: {
    // Dark text on amber in both themes: amber is already light, and inverting
    // it for dark mode would leave white text on a near-white bar.
    solid: 'bg-amber-400 text-stone-950',
    soft: 'bg-amber-50 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200',
    border: 'border-amber-300 dark:border-amber-400/40',
    gradient: 'from-amber-300 via-orange-400 to-amber-500 text-stone-950',
  },
  emerald: {
    solid: 'bg-emerald-600 text-white',
    soft: 'bg-emerald-50 text-emerald-900 dark:bg-emerald-500/10 dark:text-emerald-200',
    border: 'border-emerald-300 dark:border-emerald-500/40',
    gradient: 'from-emerald-500 via-teal-500 to-emerald-600 text-white',
  },
  rose: {
    solid: 'bg-rose-600 text-white',
    soft: 'bg-rose-50 text-rose-900 dark:bg-rose-500/10 dark:text-rose-200',
    border: 'border-rose-300 dark:border-rose-500/40',
    gradient: 'from-rose-500 via-pink-500 to-rose-600 text-white',
  },
  violet: {
    solid: 'bg-violet-600 text-white',
    soft: 'bg-violet-50 text-violet-900 dark:bg-violet-500/10 dark:text-violet-200',
    border: 'border-violet-300 dark:border-violet-500/40',
    gradient: 'from-violet-600 via-fuchsia-500 to-indigo-600 text-white',
  },
  ink: {
    // The one accent with no dark counterpart, for the same reason the
    // announcement bar has none: against a near-black page a dark bar reads as
    // one step of elevation, where inverting it would cut a white band across
    // the top of the site.
    solid: 'bg-stone-900 text-stone-100',
    soft: 'bg-stone-100 text-stone-900 dark:bg-stone-800 dark:text-stone-100',
    border: 'border-stone-300 dark:border-line',
    gradient: 'from-stone-800 via-stone-600 to-stone-900 text-stone-50',
  },
}

/** Lucide-style line icons, sized to sit on the cap height of the text beside them. */
function BannerIcon({ kind, className }: { kind: BannerKind; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      // Decorative: the message beside it already says what the offer is, and a
      // screen reader announcing "gift" first would only get in the way of it.
      aria-hidden="true"
      className={className ?? 'h-4 w-4 shrink-0'}
    >
      {kind === 'gift' ? (
        <>
          <path d="M20 12v10H4V12" />
          <path d="M2 7h20v5H2z" />
          <path d="M12 22V7" />
          <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
          <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
        </>
      ) : (
        <>
          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
          <path d="M15 18H9" />
          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
          <circle cx="17" cy="18" r="2" />
          <circle cx="7" cy="18" r="2" />
        </>
      )}
    </svg>
  )
}

export type PromoBannerProps = {
  /** Already localized, with its tokens filled in — render it as-is. */
  message: string
  look: BannerLook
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
const GUTTER = 'mx-auto max-w-7xl px-4 sm:px-6 lg:px-8'

export function PromoBanner({ message, look, kind, contained = false }: PromoBannerProps) {
  const accent = ACCENTS[look.accent]
  // Where the banner is its own coloured band the gutter goes on the text
  // inside it; where it is a shape on the page, the gutter goes around it.
  const inner = contained ? 'px-4' : GUTTER
  const frame = contained ? '' : `${GUTTER} py-3`

  switch (look.style) {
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
            className={`flex items-center gap-3 rounded-sm border border-dashed px-4 py-3 ${accent.soft} ${accent.border}`}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-current/10">
              <BannerIcon kind={kind} />
            </span>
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
  }
}
