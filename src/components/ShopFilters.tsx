import Link from 'next/link'
import type { ReactNode } from 'react'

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

  return (
    <aside className="mb-10 lg:mb-0">
      <div className="flex items-center justify-between border-b border-stone-200 pb-3 dark:border-stone-800">
        <h2 className="text-sm font-medium tracking-wide text-stone-900 uppercase dark:text-stone-100">
          {dict.filters.heading}
        </h2>
        {hasAnyFilter(filters) && (
          <Link
            href={withLocale(lang)}
            className="text-xs text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
          >
            {dict.filters.clear}
          </Link>
        )}
      </div>

      <Group title={dict.filters.category}>
        <ul className="space-y-1.5">
          {options.categories.map((category) => {
            const active = filters.category === category.slug
            return (
              <li key={category.id}>
                <Link
                  href={hrefFor(toggleCategory(filters, category.slug))}
                  scroll={false}
                  className={`text-sm transition-colors ${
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
                  className={`flex h-9 min-w-9 items-center justify-center rounded-sm border px-2 text-xs uppercase transition ${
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
                  className={`flex items-center gap-2 rounded-full border px-3 py-1 text-xs transition ${
                    active
                      ? 'border-stone-900 text-stone-900 dark:border-stone-100 dark:text-stone-100'
                      : 'border-stone-200 text-stone-600 hover:border-stone-400 dark:border-stone-500 dark:text-antique dark:hover:border-stone-300'
                  }`}
                >
                  <span
                    className="h-3 w-3 rounded-full ring-1 ring-stone-300/60 dark:ring-stone-500/60"
                    style={{ backgroundColor: colorToHex(color) }}
                  />
                  {colorLabel(color, lang)}
                </Link>
              )
            })}
          </div>
        </Group>
      )}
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
