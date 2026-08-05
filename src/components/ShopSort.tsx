import Link from 'next/link'

import { type Locale, getDictionary, withLocale } from '@/i18n'
import {
  SORT_OPTIONS,
  type ProductFilters,
  type SortKey,
  filtersToQuery,
  withSort,
} from '@/lib/filters'

/**
 * Ordering for the product grid.
 *
 * Plain links rather than a <select>, for the same reason the filters are
 * links: the grid is server-rendered, so each ordering is a real URL that can
 * be shared, bookmarked and crawled, and it works with no JavaScript.
 */
export function ShopSort({ filters, lang }: { filters: ProductFilters; lang: Locale }) {
  const dict = getDictionary(lang)
  const labels: Record<SortKey, string> = {
    newest: dict.sort.newest,
    priceAsc: dict.sort.priceAsc,
    priceDesc: dict.sort.priceDesc,
  }

  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="text-stone-500 dark:text-antique">{dict.sort.label}</span>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        {(Object.keys(SORT_OPTIONS) as SortKey[]).map((key) => {
          const active = filters.sort === key
          return (
            <Link
              key={key}
              href={`${withLocale(lang)}${filtersToQuery(withSort(filters, key))}`}
              scroll={false}
              aria-current={active ? 'true' : undefined}
              className={
                active
                  ? 'font-medium text-stone-900 underline underline-offset-4 dark:text-stone-100'
                  : 'text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100'
              }
            >
              {labels[key]}
            </Link>
          )
        })}
      </div>
    </div>
  )
}
