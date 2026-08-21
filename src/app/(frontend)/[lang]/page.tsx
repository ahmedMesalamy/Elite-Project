import { HomeHero } from '@/components/HomeHero'
import { Pagination } from '@/components/Pagination'
import { ProductCard } from '@/components/ProductCard'
import { ProductGrid } from '@/components/ProductGrid'
import { ShopFilters } from '@/components/ShopFilters'
import { ShopSort } from '@/components/ShopSort'
import { getDictionary, toLocale } from '@/i18n'
import { parseFilters } from '@/lib/filters'
import { getFilterOptions, getProducts } from '@/lib/queries'
import { getSiteContent } from '@/lib/site-settings'

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const lang = toLocale((await params).lang)
  const dict = getDictionary(lang)

  const filters = parseFilters(await searchParams)
  // All three run in the active locale, so titles, descriptions, the category
  // list and the hero copy come back already translated from Payload.
  const [{ products, totalProducts, totalPages, page }, options, site] = await Promise.all([
    getProducts(filters, lang),
    getFilterOptions(lang),
    getSiteContent(lang),
  ])

  return (
    <div>
      {/* Hero — copy, image and the image's placement all come from Site
          Settings. With no image uploaded this is copy alone. */}
      <HomeHero hero={site.hero} />

      {/* Catalog. Search used to sit here, above the filters; it now lives in
          the header, where it works from any page rather than only this one. */}
      <section className="border-t border-stone-200 pt-6 sm:pt-8 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-12 dark:border-line">
        <ShopFilters filters={filters} options={options} lang={lang} />

        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-stone-200 pb-3 dark:border-line">
            <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-smoke">
              {filters.search ? dict.home.resultsFor(filters.search) : dict.home.allProducts}
            </h2>
            {/* The count is of everything matching, not of this page. */}
            <p className="text-sm text-stone-500 dark:text-smoke">
              {dict.home.itemCount(totalProducts)}
            </p>
          </div>

          {totalProducts > 0 && (
            <div className="mt-4">
              <ShopSort filters={filters} lang={lang} />
            </div>
          )}

          {products.length === 0 ? (
            <p className="py-24 text-center text-stone-500 dark:text-smoke">
              {filters.search ? dict.home.emptySearch : dict.home.emptyFilters}
            </p>
          ) : (
            <ProductGrid density={site.layout.productGrid}>
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  // Only the first two. The hero image above now holds the
                  // fold and carries `priority` itself, so the grid is below
                  // it — eagerly loading a whole row here would compete with
                  // the image the page is actually measured on.
                  priority={index < 2}
                  cardStyle={site.layout.productCard}
                  imageFit={site.layout.imageFit}
                />
              ))}
            </ProductGrid>
          )}

          <Pagination filters={filters} page={page} totalPages={totalPages} lang={lang} />
        </div>
      </section>
    </div>
  )
}
