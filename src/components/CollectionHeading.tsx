import Link from 'next/link'

import { getDictionary, type Locale, withLocale } from '@/i18n'

/**
 * The line above a row of a collection's products: its name, its one-line
 * description, and the link onto its own page.
 *
 * Shared by the featured row, the grid style and the carousel style rather than
 * written out three times — the three differ in how the products below are
 * arranged and in nothing else, and a heading that drifts between them is how a
 * home page stops looking like one page.
 */
export function CollectionHeading({
  title,
  subtitle,
  slug,
  lang,
}: {
  title: string
  subtitle: string | null
  slug: string
  lang: Locale
}) {
  const dict = getDictionary(lang)

  return (
    <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-stone-200 pb-3 dark:border-line">
      <div className="min-w-0">
        <h2 className="font-serif text-2xl wrap-break-word text-stone-900 sm:text-3xl dark:text-stone-50">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-1 max-w-prose text-sm text-stone-500 dark:text-smoke">{subtitle}</p>
        )}
      </div>
      {/* Always offered, even when the row happens to show everything in the
          collection: the link is also how a shopper gets to a page they can
          share, and working out whether it would show them anything new is not
          worth making the header inconsistent over. */}
      <Link
        href={withLocale(lang, `/collections/${slug}`)}
        className="shrink-0 text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
      >
        {dict.collections.viewAll}
      </Link>
    </div>
  )
}
