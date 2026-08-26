import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { ProductCard } from '@/components/ProductCard'
import { ProductGrid } from '@/components/ProductGrid'
import { getDictionary, toLocale, withLocale } from '@/i18n'
import { getCollectionBySlug } from '@/lib/collections'
import { decodeSlugParam } from '@/lib/route-params'
import { getSiteContent } from '@/lib/site-settings'

type Params = { params: Promise<{ slug: string; lang: string }> }

export async function generateMetadata({ params }: Params) {
  const { slug, lang: rawLang } = await params
  const lang = toLocale(rawLang)
  const collection = await getCollectionBySlug(decodeSlugParam(slug), lang)
  if (!collection) return { title: getDictionary(lang).meta.notFound }

  const path = `/collections/${collection.slug}`
  return {
    title: collection.title,
    description: collection.subtitle ?? undefined,
    // Same treatment as a product page: these are one page in two languages,
    // not two pages competing for the same search.
    alternates: {
      canonical: withLocale(lang, path),
      languages: Object.fromEntries(
        (['en', 'ar'] as const).map((locale) => [locale, withLocale(locale, path)]),
      ),
    },
    openGraph: {
      title: collection.title,
      description: collection.subtitle ?? undefined,
      images: collection.image ? [collection.image.url] : undefined,
    },
  }
}

/**
 * One collection: its photo, its name, and the products in it.
 *
 * Where the home page's cards lead. Deliberately not a filtered view of the
 * catalogue — there are no filters, no sort and no pagination here, because the
 * order is the editor's and the whole point of a collection is that somebody
 * arranged it. A shopper who wants to slice the catalogue has the home page.
 */
export default async function CollectionPage({ params }: Params) {
  const { slug, lang: rawLang } = await params
  const lang = toLocale(rawLang)
  const dict = getDictionary(lang)

  const [collection, site] = await Promise.all([
    getCollectionBySlug(decodeSlugParam(slug), lang),
    getSiteContent(lang),
  ])
  if (!collection) notFound()

  return (
    <div>
      {collection.image ? (
        <div className="relative overflow-hidden rounded-card">
          <div className="aspect-[16/9] sm:aspect-[21/9] lg:aspect-[3/1]">
            <Image
              src={collection.image.url}
              alt={collection.image.alt}
              fill
              sizes="(min-width: 1024px) 1024px, 100vw"
              priority
              unoptimized={collection.image.isVector}
              className="object-cover"
            />
          </div>
          {/* Fixed dark scrim: the copy over it is white in both themes,
              because it sits on a photograph rather than on the page. */}
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-transparent"
          />
          <div className="absolute inset-x-0 bottom-0 p-5 text-white sm:p-8">
            <h1 className="font-serif text-3xl wrap-break-word sm:text-4xl md:text-5xl">
              {collection.title}
            </h1>
            {collection.subtitle && (
              <p className="mt-2 max-w-prose text-sm text-white/85 sm:text-base">
                {collection.subtitle}
              </p>
            )}
          </div>
        </div>
      ) : (
        // No photograph: the same information as plain type rather than an
        // empty frame holding space for a picture nobody uploaded.
        <div>
          <h1 className="font-serif text-3xl text-stone-900 sm:text-4xl md:text-5xl dark:text-stone-50">
            {collection.title}
          </h1>
          {collection.subtitle && (
            <p className="mt-2 max-w-prose text-stone-500 dark:text-smoke">{collection.subtitle}</p>
          )}
        </div>
      )}

      <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-stone-200 pb-3 sm:mt-10 dark:border-line">
        <p className="text-sm text-stone-500 dark:text-smoke">
          {dict.home.itemCount(collection.products.length)}
        </p>
        <Link
          href={withLocale(lang, '/')}
          className="text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
        >
          {dict.home.allProducts}
        </Link>
      </div>

      {collection.products.length === 0 ? (
        // A collection with nothing in it still has a page — a card can go up
        // before the products are chosen — so this says so plainly rather than
        // 404ing on a URL the home page is currently linking to.
        <p className="py-24 text-center text-stone-500 dark:text-smoke">{dict.collections.empty}</p>
      ) : (
        <ProductGrid density={site.layout.productGrid}>
          {collection.products.map((product, index) => (
            <ProductCard
              key={product.id}
              product={product}
              lang={lang}
              // The banner above carries `priority` when there is one; without
              // it this grid is the top of the page and claims the eager loads.
              priority={!collection.image && index < 2}
              look={site.layout}
            />
          ))}
        </ProductGrid>
      )}
    </div>
  )
}
