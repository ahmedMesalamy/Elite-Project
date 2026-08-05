import { Pagination } from '@/components/Pagination'
import { ProductCard } from '@/components/ProductCard'
import { SearchBar } from '@/components/SearchBar'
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
      {/* Hero — copy comes from Site Settings in the admin panel. */}
      <section className="pt-2 pb-8 sm:pb-10">
        <p className="text-xs tracking-[0.2em] text-stone-500 uppercase dark:text-antique">
          {site.hero.eyebrow}
        </p>
        {/* The heading is editable copy, so it can be any length in either
            language — `text-balance` keeps a phone-width wrap from stranding a
            single word on the last line. */}
        <h1 className="mt-3 max-w-2xl font-serif text-3xl leading-[1.1] text-balance text-stone-900 sm:text-4xl sm:leading-[1.05] md:text-5xl dark:text-stone-50">
          {site.hero.heading}
        </h1>
        <p className="mt-4 max-w-xl whitespace-pre-line text-stone-600 dark:text-stone-300">
          {site.hero.subheading}
        </p>
      </section>

      {/* Search */}
      <div className="border-t border-stone-200 pt-6 sm:pt-8 dark:border-stone-800">
        <SearchBar />
      </div>

      {/* Catalog */}
      <section className="mt-8 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-12">
        <ShopFilters filters={filters} options={options} lang={lang} />

        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-stone-200 pb-3 dark:border-stone-800">
            <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-antique">
              {filters.search ? dict.home.resultsFor(filters.search) : dict.home.allProducts}
            </h2>
            {/* The count is of everything matching, not of this page. */}
            <p className="text-sm text-stone-500 dark:text-antique">
              {dict.home.itemCount(totalProducts)}
            </p>
          </div>

          {totalProducts > 0 && (
            <div className="mt-4">
              <ShopSort filters={filters} lang={lang} />
            </div>
          )}

          {products.length === 0 ? (
            <p className="py-24 text-center text-stone-500 dark:text-antique">
              {filters.search ? dict.home.emptySearch : dict.home.emptyFilters}
            </p>
          ) : (
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:mt-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 xl:grid-cols-4">
              {products.map((product, index) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  lang={lang}
                  // The widest breakpoint shows four per row; eagerly loading
                  // that many covers the fold without preloading the whole grid.
                  priority={index < 4}
                />
              ))}
            </div>
          )}

          <Pagination filters={filters} page={page} totalPages={totalPages} lang={lang} />
        </div>
      </section>
    </div>
  )
}
