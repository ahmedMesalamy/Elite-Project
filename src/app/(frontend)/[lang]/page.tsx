import { FeaturedCollection } from '@/components/FeaturedCollection'
import { HomeCollections } from '@/components/HomeCollections'
import { HomeHero } from '@/components/HomeHero'
import { Pagination } from '@/components/Pagination'
import { ProductCard } from '@/components/ProductCard'
import { ProductGrid } from '@/components/ProductGrid'
import { ShopFilters } from '@/components/ShopFilters'
import { ShopSort } from '@/components/ShopSort'
import { getDictionary, toLocale } from '@/i18n'
import { getCollectionById, getHomeCollections } from '@/lib/collections'
import { hasAnyFilter, parseFilters } from '@/lib/filters'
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

  /**
   * Merchandising is for the home page, not for search results.
   *
   * Somebody who has typed "hoodie" or ticked a size is asking a question, and
   * answering it under a summer-sale banner and a row of best sellers buries
   * the answer. So both blocks are dropped the moment any filter is on, or the
   * shopper has paged past the first screen — where they are deep in the
   * catalogue and a banner is just something else to scroll past.
   */
  const merchandising = !hasAnyFilter(filters) && filters.page === 1

  // Only fetched when they will actually be rendered. `getHomeCollections`
  // returns [] for a shop that has created none, and `featuredCollection` is
  // null until one is chosen — so a shop that ignores this feature entirely
  // makes no extra queries and gets the page it had before.
  const [homeCollections, featured] = merchandising
    ? await Promise.all([
        getHomeCollections(lang),
        site.featuredCollection
          ? getCollectionById(site.featuredCollection.id, lang, site.featuredCollection.limit)
          : null,
      ])
    : [[], null]

  return (
    <div>
      {/* Hero — copy, image and the image's placement all come from Site
          Settings. With no image uploaded this is copy alone. */}
      <HomeHero hero={site.hero} size={site.layout.heroSize} />

      {/* The chosen collection's products first — it is the one thing the shop
          singled out, so nothing should get above it — then every collection
          that asked for a place on the home page, each in the treatment it was
          given, in the order it was given. */}
      {featured && (
        <FeaturedCollection collection={featured} lang={lang} layout={site.layout} leading />
      )}
      <HomeCollections
        collections={homeCollections}
        lang={lang}
        layout={site.layout}
        leading={!featured}
      />

      {/* Catalog. Search used to sit here, above the filters; it now lives in
          the header, where it works from any page rather than only this one. */}
      <section className="mt-10 border-t border-stone-200 pt-6 sm:mt-14 sm:pt-8 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-12 dark:border-line">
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
                  // Only the first two, and only when nothing is featured above
                  // them — otherwise the row that is actually first on the page
                  // has already claimed the eager loads.
                  priority={!featured && index < 2}
                  look={site.layout}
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
