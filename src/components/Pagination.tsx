import Link from 'next/link'

import { type Locale, getDictionary, withLocale } from '@/i18n'
import { type ProductFilters, filtersToQuery, withPage } from '@/lib/filters'

/**
 * Previous / next paging for the product grid.
 *
 * Deliberately not a numbered page list: the catalogue is small enough that
 * "page 7 of 9" earns nothing, and prev/next stays legible on a phone in both
 * reading directions. `rel="prev"`/`rel="next"` tell crawlers the pages belong
 * to one sequence.
 *
 * The arrows are logical characters, not ← and →: under RTL "next" is to the
 * left, and hard-coding the glyph would point the wrong way in Arabic.
 */
export function Pagination({
  filters,
  page,
  totalPages,
  lang,
}: {
  filters: ProductFilters
  page: number
  totalPages: number
  lang: Locale
}) {
  if (totalPages <= 1) return null

  const dict = getDictionary(lang)
  const hrefFor = (target: number) =>
    `${withLocale(lang)}${filtersToQuery(withPage(filters, target))}`

  const buttonClass =
    'inline-flex min-h-11 items-center rounded-sm border px-3 text-sm transition-colors sm:px-4'
  const linkClass = `${buttonClass} border-stone-300 hover:border-stone-900 dark:border-stone-500 dark:hover:border-stone-200`
  const disabledClass = `${buttonClass} cursor-not-allowed border-stone-200 text-stone-400 dark:border-stone-800 dark:text-stone-600`

  return (
    <nav
      className="mt-12 flex flex-wrap items-center justify-between gap-x-4 gap-y-3"
      aria-label={dict.pagination.label}
    >
      {page > 1 ? (
        <Link href={hrefFor(page - 1)} rel="prev" className={linkClass}>
          {dict.pagination.previous}
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled>
          {dict.pagination.previous}
        </span>
      )}

      {/* Ordered second in the markup so a wrap puts the two buttons together
          on one line, rather than stranding "next" below the position text. */}
      <p className="order-last w-full text-center text-sm text-stone-500 sm:order-none sm:w-auto dark:text-antique">
        {dict.pagination.position(page, totalPages)}
      </p>

      {page < totalPages ? (
        <Link href={hrefFor(page + 1)} rel="next" className={linkClass}>
          {dict.pagination.next}
        </Link>
      ) : (
        <span className={disabledClass} aria-disabled>
          {dict.pagination.next}
        </span>
      )}
    </nav>
  )
}
