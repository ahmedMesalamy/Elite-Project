'use client'

import Link from 'next/link'
import { useId, useState, type ReactNode, type SVGProps } from 'react'

/**
 * Shows the filter groups inline on desktop, behind a toggle on phones.
 *
 * The filters are a tall column — every category, every size, every colour. On
 * a wide screen they sit in their own gutter beside the grid and cost nothing;
 * on a phone they stack *above* the grid, so the shopper scrolled through the
 * whole filter set before reaching the first product.
 *
 * The children are server-rendered by ShopFilters and passed through, so this
 * component adds interactivity without pulling the filter links themselves —
 * or the queries behind them — into the client bundle. Collapsed is the
 * server-rendered state, which is correct at every width: `lg:block` reveals
 * the panel on desktop with CSS alone, so there is nothing for hydration to
 * correct and no flash of a panel opening on load.
 */
export function ShopFiltersDisclosure({
  heading,
  activeCount,
  activeCountLabel,
  clearLabel,
  clearHref,
  children,
}: {
  heading: string
  /** How many filter values are on. Drives the badge and the a11y label. */
  activeCount: number
  activeCountLabel: string
  clearLabel: string
  /** The localized shop root with no query — null when nothing is filtered. */
  clearHref: string | null
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-b border-stone-200 pb-3 dark:border-stone-800">
        {/* Phones get a button; from `lg` the same text is a plain heading,
            because the panel below it can no longer be collapsed. */}
        <button
          type="button"
          onClick={() => setOpen((value) => !value)}
          aria-expanded={open}
          aria-controls={panelId}
          className="-ms-1 inline-flex min-h-11 items-center gap-2 rounded-sm px-1 text-sm font-medium tracking-wide text-stone-900 uppercase lg:hidden dark:text-stone-100"
        >
          {heading}
          {activeCount > 0 && (
            <span
              className="rounded-full bg-stone-900 px-2 py-0.5 text-xs font-medium text-white dark:bg-stone-100 dark:text-stone-900"
              // The badge is a glance-value for sighted users; screen readers
              // get the spelled-out count instead of a bare number.
              aria-label={activeCountLabel}
            >
              {activeCount}
            </span>
          )}
          <ChevronIcon className={`transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>

        <h2 className="hidden text-sm font-medium tracking-wide text-stone-900 uppercase lg:block dark:text-stone-100">
          {heading}
        </h2>

        {clearHref && (
          <Link
            href={clearHref}
            className="inline-flex min-h-11 items-center text-xs text-stone-500 underline underline-offset-4 hover:text-stone-900 lg:min-h-0 dark:text-antique dark:hover:text-stone-100"
          >
            {clearLabel}
          </Link>
        )}
      </div>

      <div id={panelId} className={`${open ? 'block' : 'hidden'} lg:block`}>
        {children}
      </div>
    </>
  )
}

function ChevronIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  )
}
