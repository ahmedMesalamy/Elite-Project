'use client'

import { Children, type ReactNode, useCallback, useEffect, useRef, useState } from 'react'

import type { CarouselMotion, CarouselSize } from '@/lib/collection-display'

/**
 * A collection's products on one row that scrolls sideways, optionally
 * advancing on its own.
 *
 * The scrolling is the browser's, not ours: a flex row with `overflow-x-auto`
 * and CSS scroll snapping. Every wheel, trackpad swipe, touch drag, scrollbar
 * and arrow key already works on that, in both text directions, with momentum,
 * before a line of JavaScript runs — and with JavaScript disabled or still
 * loading the row is a plain scrollable strip rather than a stack of hidden
 * slides. The script here only adds the two buttons and the timer.
 *
 * ## Why the children arrive as children
 *
 * The slides are `ProductCard`s, which are server components — they read the
 * dictionary and resolve media on the server. A client component cannot import
 * one. So the server renders the cards and hands them down as `children`, and
 * this file never learns what a product is.
 *
 * ## Two ways of moving
 *
 * `step` jumps a screenful and rests, driven by a timer scrolling the same
 * container a person would scroll by hand. `glide` never rests: the row is
 * duplicated once and a CSS animation translates it by exactly one copy's
 * width, so the moment it would show the seam it is back where it started and
 * the loop is invisible. That one is CSS rather than JavaScript on purpose —
 * a transform animation runs on the compositor, off the main thread, which is
 * what keeps a continuously moving row from costing the page its smoothness.
 *
 * ## Autoplay, and every reason to stop
 *
 * Motion that a reader cannot stop is a genuine accessibility failure, not a
 * matter of taste, so the timer yields to all of:
 *
 *   - `prefers-reduced-motion`, which disables autoplay outright and downgrades
 *     the button scrolls to instant jumps;
 *   - an explicit pause button, which is the control WCAG actually asks for —
 *     hover and focus are not enough on their own;
 *   - a pointer over the row, or focus inside it, so it never moves out from
 *     under somebody reading or tabbing through it;
 *   - a touch or drag in progress, and a few seconds after it ends;
 *   - the row being scrolled off screen, or the tab being in the background,
 *     because advancing a carousel nobody is looking at only burns battery.
 */
/**
 * How wide each card is drawn, per `size`.
 *
 * Kept here, next to the markup it lands on, rather than in `collection-display`
 * with the union it belongs to — the same split the layout options make, where
 * the name of a choice lives with its meaning and the class it resolves to
 * lives with the component. A sliver of the next card always shows on a phone
 * (the fractional first value), which is what tells a touch device the row
 * scrolls at all; `large` simply shows fewer, wider cards at each breakpoint.
 */
const STEP_WIDTHS: Record<CarouselSize, string> = {
  standard: 'w-[70%] shrink-0 sm:w-[calc((100%-2.5rem)/3)] xl:w-[calc((100%-3.75rem)/4)]',
  large: 'w-[82%] shrink-0 sm:w-[calc((100%-1.25rem)/2)] xl:w-[calc((100%-2.5rem)/3)]',
}

const GLIDE_WIDTHS: Record<CarouselSize, string> = {
  standard: 'w-60 shrink-0 sm:w-72',
  large: 'w-72 shrink-0 sm:w-[24rem]',
}

export function CollectionCarousel({
  children,
  autoplay,
  motion,
  size,
  autoplaySeconds,
  labels,
}: {
  children: ReactNode
  autoplay: boolean
  motion: CarouselMotion
  size: CarouselSize
  autoplaySeconds: number
  labels: { region: string; previous: string; next: string; pause: string; play: string }
}) {
  const scroller = useRef<HTMLUListElement>(null)
  /** Null until measured, so the buttons are not drawn before we know they are needed. */
  const [overflows, setOverflows] = useState(false)
  const [playing, setPlaying] = useState(autoplay)
  /** Hover, focus, off-screen, background tab — any one holds the timer. */
  const held = useRef(0)
  /** A gesture holds it differently; see `touched` below. */
  const quietUntil = useRef(0)
  const [reducedMotion, setReducedMotion] = useState(false)

  /* --- Measuring ---------------------------------------------------------- */

  // Whether there is anything to scroll at all depends on the viewport, the
  // font, and how many products the editor picked — none of which the server
  // knows. Four products fill a desktop row and overflow a phone, so this is
  // measured on the client and re-measured whenever the box changes size.
  useEffect(() => {
    const el = scroller.current
    if (!el) return
    const measure = () => setOverflows(el.scrollWidth - el.clientWidth > 4)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    for (const child of Array.from(el.children)) observer.observe(child)
    return () => observer.disconnect()
  }, [children])

  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReducedMotion(query.matches)
    sync()
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])

  /* --- Scrolling ---------------------------------------------------------- */

  /**
   * Advances by one visible page, wrapping at the ends.
   *
   * Direction-agnostic by construction. In a right-to-left page the scroll
   * offset runs negative, so the sign of a "forward" scroll is read off the
   * element's computed direction rather than assumed — and the distance
   * travelled is `clientWidth`, whatever number of cards that happens to be at
   * this viewport.
   */
  const page = useCallback((forward: boolean) => {
    const el = scroller.current
    if (!el) return
    const behavior: ScrollBehavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'auto'
      : 'smooth'
    const sign = getComputedStyle(el).direction === 'rtl' ? -1 : 1
    const max = el.scrollWidth - el.clientWidth
    const at = Math.abs(el.scrollLeft)

    // A few pixels of tolerance: fractional layout widths mean the end of the
    // scroll is rarely the exact integer `max`, and a carousel that refuses to
    // wrap because it is 0.5px short of the end looks broken.
    if (forward && at >= max - 4) return el.scrollTo({ left: 0, behavior })
    if (!forward && at <= 4) return el.scrollTo({ left: sign * max, behavior })
    el.scrollBy({ left: (forward ? sign : -sign) * el.clientWidth, behavior })
  }, [])

  /* --- The timer ---------------------------------------------------------- */

  const hold = useCallback(() => {
    held.current += 1
  }, [])
  const release = useCallback(() => {
    held.current = Math.max(0, held.current - 1)
  }, [])

  useEffect(() => {
    if (!playing || reducedMotion || !overflows) return
    const id = window.setInterval(() => {
      if (held.current === 0 && Date.now() >= quietUntil.current) page(true)
    }, autoplaySeconds * 1000)
    return () => window.clearInterval(id)
  }, [playing, reducedMotion, overflows, autoplaySeconds, page])

  // A background tab and an off-screen row are both "nobody is looking".
  useEffect(() => {
    const el = scroller.current
    if (!el) return

    const onVisibility = () => (document.hidden ? hold() : release())
    document.addEventListener('visibilitychange', onVisibility)

    let offScreen = false
    const observer = new IntersectionObserver(
      ([entry]) => {
        const nowOff = !entry?.isIntersecting
        if (nowOff === offScreen) return
        offScreen = nowOff
        nowOff ? hold() : release()
      },
      { threshold: 0.2 },
    )
    observer.observe(el)

    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      observer.disconnect()
    }
  }, [hold, release])

  /**
   * A drag or a swipe keeps the carousel still until a few seconds after it
   * ends.
   *
   * Resuming the instant a finger lifts is the behaviour that makes a carousel
   * feel like it is fighting you: you swipe to the product you wanted and it
   * slides on before you have looked at it.
   *
   * A deadline rather than a matching hold/release pair on the counter above,
   * because a gesture has no reliable end. A pointer that goes down on a card
   * and comes up outside the row — a drag that overshoots, a finger that slides
   * off the edge — fires no `pointerup` here at all, and a paired release that
   * never runs would leave the carousel frozen for the rest of the visit. A
   * timestamp cannot be left unbalanced: the worst a missed event costs is that
   * the row stays still for a few seconds longer than it needed to.
   */
  const touched = useCallback(() => {
    quietUntil.current = Date.now() + 4000
  }, [])

  /* --- Gliding ------------------------------------------------------------ */

  /**
   * The continuous version, which is a different component in all but name.
   *
   * No scroll container, no timer, no paging: two identical copies of the row
   * side by side, translated by exactly one copy's width on a loop. The second
   * copy exists only so that something is arriving as the first leaves — it is
   * `aria-hidden`, because a screen reader being read every product twice is
   * not a feature.
   *
   * The whole thing collapses to the stepping version when a reader has asked
   * for reduced motion. That is not a degraded fallback: a row that does not
   * move is exactly what they asked for, and the stepping markup is the one
   * that stays useful when it is standing still, because it can still be
   * scrolled and paged by hand.
   */
  if (motion === 'glide' && autoplay && !reducedMotion) {
    const items = Children.toArray(children)
    // One product's worth of travel per `autoplaySeconds`, so the pace an
    // editor set means the same thing in both motions.
    const duration = Math.max(items.length, 1) * autoplaySeconds

    const track = (hidden: boolean) => (
      <ul
        aria-hidden={hidden || undefined}
        className="marquee__track"
        style={{ animationDuration: `${duration}s` }}
      >
        {items.map((child, index) => (
          // A fixed width, not the stepping row's percentage: the track is
          // sized by its contents, so a percentage width on a child would be
          // resolving against a width its own contents decide.
          <li key={index} className={GLIDE_WIDTHS[size]}>
            {child}
          </li>
        ))}
      </ul>
    )

    return (
      <div
        role="group"
        aria-roledescription="carousel"
        aria-label={labels.region}
        // `marquee` carries the hover, focus and reduced-motion rules; the
        // paused class is the button's doing. Both are in styles.css, because
        // pausing an animation from React means re-rendering to change a style
        // attribute, and this way it is one class toggle the compositor honours.
        className={`marquee mt-6 sm:mt-8 ${playing ? '' : 'marquee--paused'}`}
      >
        <div className="marquee__viewport -mx-4 px-4 sm:-mx-6 sm:px-6">
          {track(false)}
          {track(true)}
        </div>
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => setPlaying((on) => !on)}
            aria-label={playing ? labels.pause : labels.play}
            className={CONTROL_CLASS}
          >
            {playing ? <PauseIcon /> : <PlayIcon />}
          </button>
        </div>
      </div>
    )
  }

  /* --- Stepping ----------------------------------------------------------- */

  const showControls = overflows
  const showPause = showControls && autoplay && motion === 'step' && !reducedMotion

  return (
    <div
      // A labelled group rather than a region: it is a set of links, and giving
      // every collection on the page a landmark would clutter the landmark list
      // without helping anyone navigate.
      role="group"
      aria-roledescription="carousel"
      aria-label={labels.region}
      className="relative mt-6 sm:mt-8"
      onPointerEnter={hold}
      onPointerLeave={release}
      onFocusCapture={hold}
      onBlurCapture={release}
    >
      <ul
        ref={scroller}
        onPointerDown={touched}
        onPointerUp={touched}
        onTouchStart={touched}
        onTouchEnd={touched}
        // `snap-x` with `snap-mandatory` lands each card at the start edge, so a
        // page scroll never leaves a card half cut off. `scroll-px` matches the
        // container padding so the snapped card is not flush against the edge.
        // The scrollbar is hidden because the buttons and the peeking next card
        // already say the row scrolls — see `.no-scrollbar` in styles.css.
        className="no-scrollbar -mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-smooth px-4 pb-2 sm:-mx-6 sm:gap-5 sm:px-6"
      >
        {Children.map(children, (child, index) => (
          <li
            // Basis rather than a fixed width, so the cards divide the row
            // evenly at each breakpoint. The fractional basis on the smallest
            // screens is deliberate: a sliver of the next card is what tells a
            // shopper on a phone that the row scrolls at all.
            className={`snap-start ${STEP_WIDTHS[size]}`}
            key={index}
          >
            {child}
          </li>
        ))}
      </ul>

      {showControls && (
        <div className="mt-3 flex items-center justify-end gap-2">
          {showPause && (
            <button
              type="button"
              onClick={() => setPlaying((on) => !on)}
              aria-label={playing ? labels.pause : labels.play}
              className={CONTROL_CLASS}
            >
              {playing ? <PauseIcon /> : <PlayIcon />}
            </button>
          )}
          <button
            type="button"
            onClick={() => page(false)}
            aria-label={labels.previous}
            className={CONTROL_CLASS}
          >
            {/* Flipped by the page's own direction, so "previous" points the way
                the reader came from in both languages. */}
            <ChevronIcon className="rtl:rotate-180" />
          </button>
          <button
            type="button"
            onClick={() => page(true)}
            aria-label={labels.next}
            className={CONTROL_CLASS}
          >
            <ChevronIcon className="rotate-180 rtl:rotate-0" />
          </button>
        </div>
      )}
    </div>
  )
}

/** The three round buttons under a carousel, which are one button three times. */
const CONTROL_CLASS =
  'flex size-9 items-center justify-center rounded-control border border-stone-300 text-stone-600 transition-colors hover:bg-stone-100 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none dark:border-line dark:text-smoke dark:hover:bg-stone-800'

/* Icons are inline paths rather than an icon package: three glyphs is not worth
   a dependency, and these ship in the same bytes as the component. */

function ChevronIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={`size-4 ${className ?? ''}`} fill="none">
      <path
        d="M15 6l-6 6 6 6"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="currentColor">
      <rect x="7" y="5" width="3.5" height="14" rx="1" />
      <rect x="13.5" y="5" width="3.5" height="14" rx="1" />
    </svg>
  )
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="size-4" fill="currentColor">
      <path d="M8 5.5v13a1 1 0 0 0 1.53.85l10-6.5a1 1 0 0 0 0-1.7l-10-6.5A1 1 0 0 0 8 5.5z" />
    </svg>
  )
}
