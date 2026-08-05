import Link from 'next/link'
import type { ReactNode } from 'react'

import { ShopFiltersDisclosure } from '@/components/ShopFiltersDisclosure'
import { type Locale, getDictionary, withLocale } from '@/i18n'
import { colorLabel, colorToHex } from '@/lib/colors'
import {
  type ProductFilters,
  filtersToQuery,
  hasAnyFilter,
  toggleCategory,
  toggleColor,
  toggleSize,
} from '@/lib/filters'
import type { FilterOptions } from '@/lib/queries'

export function ShopFilters({
  filters,
  options,
  lang,
}: {
  filters: ProductFilters
  options: FilterOptions
  lang: Locale
}) {
  const dict = getDictionary(lang)
  // Filters are plain links back to the localized shop root with an updated
  // query string — server-rendered navigation, no client-side JavaScript.
  const hrefFor = (next: ProductFilters) => `${withLocale(lang)}${filtersToQuery(next)}`

  // What the badge on the phone-width toggle counts. Search is deliberately
  // excluded: it has its own visible box above the grid, so counting it here
  // would point the shopper at a panel that cannot clear it.
  const activeCount = (filters.category ? 1 : 0) + filters.sizes.length + filters.colors.length

  return (
    <aside className="mb-8 lg:mb-0">
      <ShopFiltersDisclosure
        heading={dict.filters.heading}
        activeCount={activeCount}
        activeCountLabel={dict.filters.activeCount(activeCount)}
        clearLabel={dict.filters.clear}
        clearHref={hasAnyFilter(filters) ? withLocale(lang) : null}
      >
        <Group title={dict.filters.category}>
          <ul>
            {options.categories.map((category) => {
              const active = filters.category === category.slug
              return (
                <li key={category.id}>
                  <Link
                    href={hrefFor(toggleCategory(filters, category.slug))}
                    scroll={false}
                    // A list of text links is the hardest thing on this page to
                    // hit with a thumb, so each one is a full-width row of its
                    // own on touch. From `lg` it tightens back to a text list,
                    // where a cursor makes the extra height wasted gutter.
                    className={`flex min-h-11 items-center text-sm transition-colors lg:min-h-0 lg:py-0.5 ${
                      active
                        ? 'font-medium text-stone-900 underline underline-offset-4 dark:text-stone-100'
                        : 'text-stone-600 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100'
                    }`}
                  >
                    {category.title}
                  </Link>
                </li>
              )
            })}
          </ul>
        </Group>

        {options.sizes.length > 0 && (
          <Group title={dict.filters.size}>
            <div className="flex flex-wrap gap-2">
              {options.sizes.map((size) => {
                const active = filters.sizes.includes(size)
                return (
                  <Link
                    key={size}
                    href={hrefFor(toggleSize(filters, size))}
                    scroll={false}
                    // Size codes (XS…XXL) stay Latin in both languages — they are
                    // the values printed on the garment labels themselves.
                    data-bidi="isolate"
                    className={`flex h-11 min-w-11 items-center justify-center rounded-sm border px-2 text-xs uppercase transition lg:h-9 lg:min-w-9 ${
                      active
                        ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                        : 'border-stone-300 text-stone-700 hover:border-stone-900 dark:border-stone-500 dark:text-stone-300 dark:hover:border-stone-200'
                    }`}
                  >
                    {size}
                  </Link>
                )
              })}
            </div>
          </Group>
        )}

        {options.colors.length > 0 && (
          <Group title={dict.filters.color}>
            <div className="flex flex-wrap gap-2">
              {options.colors.map((color) => {
                const active = filters.colors.includes(color)
                return (
                  <Link
                    key={color}
                    // The query value stays the canonical English color; only the
                    // label is translated, so filter links work in both languages.
                    href={hrefFor(toggleColor(filters, color))}
                    scroll={false}
                    className={`flex min-h-11 items-center gap-2 rounded-full border px-3 text-xs transition lg:min-h-0 lg:py-1 ${
                      active
                        ? 'border-stone-900 text-stone-900 dark:border-stone-100 dark:text-stone-100'
                        : 'border-stone-200 text-stone-600 hover:border-stone-400 dark:border-stone-500 dark:text-antique dark:hover:border-stone-300'
                    }`}
                  >
                    <span
                      className="h-3 w-3 shrink-0 rounded-full ring-1 ring-stone-300/60 dark:ring-stone-500/60"
                      style={{ backgroundColor: colorToHex(color) }}
                    />
                    {colorLabel(color, lang)}
                  </Link>
                )
              })}
            </div>
          </Group>
        )}
      </ShopFiltersDisclosure>
    </aside>
  )
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-6">
      <h3 className="mb-3 text-xs font-medium tracking-wide text-stone-400 dark:text-antique uppercase">
        {title}
      </h3>
      {children}
    </div>
  )
}
