import Link from 'next/link'
import type { ReactNode } from 'react'

/**
 * A header destination shown as an icon, naming itself on hover.
 *
 * An icon on its own is a guess — a bag and a person are conventional enough to
 * read, but "conventional enough" is not a label. So the name is always there
 * for assistive tech as the link's accessible name, and appears visually on
 * hover or keyboard focus for everyone else.
 *
 * The visible label is `aria-hidden`: it is a second rendering of the accessible
 * name, not extra information, and without that a screen reader would announce
 * the same word twice. That also means no `role="tooltip"` — the name is already
 * on the link, so there is nothing left to describe.
 *
 * Tailwind's `hover:` only applies under `(hover: hover)`, so the reveal cannot
 * strand itself open on a touch screen after a tap.
 */
export function NavIconLink({
  href,
  label,
  tooltip,
  badge,
  icon,
}: {
  href: string
  /** The link's accessible name. Carries the count when there is one. */
  label: string
  /** The text revealed on hover. Defaults to `label` — pass this when the
   *  accessible name says more than the label should, as the bag's does. */
  tooltip?: string
  /** A count drawn on the icon. Null or 0 draws nothing. */
  badge?: number | null
  icon: ReactNode
}) {
  return (
    <Link
      href={href}
      aria-label={label}
      // Sized to match ThemeToggle so every icon control in the bar is the same
      // circle: 44px for a thumb, tightening to 32 from `md` for a cursor.
      className="group relative inline-flex h-11 w-11 items-center justify-center rounded-full text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none md:h-8 md:w-8 dark:text-smoke dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:ring-stone-500"
    >
      <span className="relative flex">
        {icon}
        {badge ? (
          <span
            aria-hidden
            // `inset-e` rather than `right`, so the badge sits on the outer
            // corner of the icon in Arabic instead of crossing over it.
            className="absolute -top-1.5 -inset-e-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-stone-900 px-1 text-[10px] leading-none font-medium text-white dark:bg-stone-100 dark:text-stone-900"
          >
            {badge}
          </span>
        ) : null}
      </span>

      <span
        aria-hidden
        // `pointer-events-none` keeps the label from sitting between the cursor
        // and the link it belongs to, which would flicker the hover state.
        className="pointer-events-none absolute top-full left-1/2 z-10 mt-1 -translate-x-1/2 rounded-control bg-stone-900 px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 dark:bg-stone-100 dark:text-stone-900"
      >
        {tooltip ?? label}
      </span>
    </Link>
  )
}
