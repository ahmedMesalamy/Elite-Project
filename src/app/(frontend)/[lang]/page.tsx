import Image from 'next/image'

import { Pagination } from '@/components/Pagination'
import { ProductCard } from '@/components/ProductCard'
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
      <section className="pb-8 sm:pb-10">
        <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
          <div className="order-2 lg:order-1">
            <p className="text-xs tracking-[0.2em] text-stone-500 uppercase dark:text-smoke">
              {site.hero.eyebrow}
            </p>
            {/* The heading is editable copy, so it can be any length in either
                language — `text-balance` keeps a phone-width wrap from
                stranding a single word on the last line. */}
            <h1 className="mt-3 font-serif text-3xl leading-[1.1] text-balance text-stone-900 sm:text-4xl sm:leading-[1.05] md:text-5xl dark:text-stone-50">
              {site.hero.heading}
            </h1>
            <p className="mt-4 max-w-xl whitespace-pre-line text-stone-600 dark:text-stone-300">
              {site.hero.subheading}
            </p>
          </div>

          {/* Image first on a phone, where a picture opens the page better than
              a paragraph does, and second on desktop, where the copy leads and
              the eye travels inward from the margin.

              `alt=""` because it is decorative: the heading beside it already
              says what the shop sells, and a screen reader announcing a rack of
              clothes here would only repeat the sentence next to it. */}
          <div className="relative order-1 aspect-5/4 overflow-hidden rounded-lg bg-surface sm:aspect-video lg:order-2 lg:aspect-4/3">
            <Image
              src="/hero.jpg"
              alt=""
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              priority
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Catalog. Search used to sit here, above the filters; it now lives in
          the header, where it works from any page rather than only this one. */}
      <section className="border-t border-stone-200 pt-6 sm:pt-8 lg:grid lg:grid-cols-[13rem_1fr] lg:gap-12 dark:border-stone-800">
        <ShopFilters filters={filters} options={options} lang={lang} />

        <div>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-stone-200 pb-3 dark:border-stone-800">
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
            <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 sm:mt-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 xl:grid-cols-4">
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
