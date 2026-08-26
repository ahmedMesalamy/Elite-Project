import Link from 'next/link'

import { ProductCard } from '@/components/ProductCard'
import { ProductGrid } from '@/components/ProductGrid'
import { getDictionary, type Locale, withLocale } from '@/i18n'
import type { ResolvedCollection } from '@/lib/collections'
import type { LayoutSettings } from '@/lib/layout'

/**
 * The collection whose products lead the home page — whatever the shop chose
 * under Site Settings → Home page.
 *
 * It sits above the catalogue rather than replacing it, and that is a decision
 * worth defending: this site has no separate /shop route, so the home page's
 * grid *is* the catalogue, and swapping it out would leave the storefront with
 * no way to browse everything. Above it, these are still the first products
 * anybody sees — which is what featuring something means.
 *
 * Drawn with the same `ProductCard` and `ProductGrid` as the catalogue, in the
 * shop's chosen density and card treatment, so a featured row reads as the same
 * shop rather than a widget bolted onto it.
 */
export function FeaturedCollection({
  collection,
  lang,
  layout,
  /** True when this row is the first thing under the hero. */
  leading,
}: {
  collection: ResolvedCollection
  lang: Locale
  layout: LayoutSettings
  leading: boolean
}) {
  // An empty collection renders nothing at all. A shop can create one and put
  // its card up before choosing the products, and a heading over a blank strip
  // is worse than no heading.
  if (collection.products.length === 0) return null

  const dict = getDictionary(lang)
  const href = withLocale(lang, `/collections/${collection.slug}`)

  return (
    <section className="mt-10 sm:mt-14">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-stone-200 pb-3 dark:border-line">
        <div className="min-w-0">
          <h2 className="font-serif text-2xl wrap-break-word text-stone-900 sm:text-3xl dark:text-stone-50">
            {collection.title}
          </h2>
          {collection.subtitle && (
            <p className="mt-1 max-w-prose text-sm text-stone-500 dark:text-smoke">
              {collection.subtitle}
            </p>
          )}
        </div>
        {/* Always offered, even when the row happens to show everything in the
            collection: the link is also how a shopper gets to a page they can
            share, and working out whether it would show them anything new is
            not worth making the header inconsistent over. */}
        <Link
          href={href}
          className="shrink-0 text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
        >
          {dict.collections.viewAll}
        </Link>
      </div>

      <ProductGrid density={layout.productGrid}>
        {collection.products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            lang={lang}
            // Only when this row is what follows the hero, and only the first
            // two: any further and the row competes with the hero image the
            // page is actually measured on.
            priority={leading && index < 2}
            look={layout}
          />
        ))}
      </ProductGrid>
    </section>
  )
}
