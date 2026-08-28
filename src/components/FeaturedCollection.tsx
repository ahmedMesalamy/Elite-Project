import { CollectionHeading } from '@/components/CollectionHeading'
import { ProductCard } from '@/components/ProductCard'
import { ProductGrid } from '@/components/ProductGrid'
import type { Locale } from '@/i18n'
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

  return (
    <section className="mt-10 sm:mt-14">
      <CollectionHeading
        title={collection.title}
        subtitle={collection.subtitle}
        slug={collection.slug}
        lang={lang}
      />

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
