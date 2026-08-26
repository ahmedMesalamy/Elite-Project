import Image from 'next/image'
import Link from 'next/link'

import { getDictionary, type Locale, withLocale } from '@/i18n'
import type { CollectionCard } from '@/lib/collections'

/**
 * The photo cards that send shoppers into a collection — "Summer sale",
 * "Best sellers" — shown on the home page for every collection with
 * "Show on the home page" ticked.
 *
 * One card gets the full width, because a lone tile floating in half the page
 * reads as something that failed to load. Two or more share a grid, since at
 * that point they are a set and want to be compared. Beyond that the grid
 * simply wraps.
 *
 * The image is the card: the copy sits on top of it under a gradient rather
 * than beside it, which is what keeps a row of these looking like a shop front
 * instead of a row of blog posts. Without an image the same card renders as
 * type on a plain panel — a shop can put a collection up before it has a
 * photograph for it, and the layout should not fall apart in the meantime.
 */
export function CollectionCards({
  collections,
  lang,
}: {
  collections: CollectionCard[]
  lang: Locale
}) {
  if (collections.length === 0) return null
  const dict = getDictionary(lang)
  const single = collections.length === 1

  return (
    <section className="mt-10 sm:mt-14" aria-label={dict.collections.sectionLabel}>
      <div className={single ? '' : 'grid gap-4 sm:gap-6 md:grid-cols-2'}>
        {collections.map((collection, index) => (
          <Link
            key={collection.id}
            href={withLocale(lang, `/collections/${collection.slug}`)}
            className="group relative block overflow-hidden rounded-card bg-stone-100 dark:bg-stone-900"
          >
            {collection.image ? (
              <>
                <div className={single ? 'aspect-[21/9] sm:aspect-[3/1]' : 'aspect-[16/10]'}>
                  <Image
                    src={collection.image.url}
                    alt={collection.image.alt}
                    fill
                    // The single card spans the content column; the others are
                    // half of it above `md`. Getting this wrong is the
                    // difference between a 1600px file and a 700px one.
                    sizes={
                      single
                        ? '(min-width: 1024px) 1024px, 100vw'
                        : '(min-width: 768px) 50vw, 100vw'
                    }
                    // Only the first is likely above the fold, and only when it
                    // is the full-width one — the hero above it already carries
                    // `priority` and should not be competing with a whole row.
                    priority={single && index === 0}
                    unoptimized={collection.image.isVector}
                    className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                </div>
                {/* Fixed dark scrim rather than a theme-aware one: the text on
                    top is white in both themes because it sits on a photograph,
                    not on the page. */}
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
                />
              </>
            ) : (
              <div className={single ? 'aspect-[21/9] sm:aspect-[4/1]' : 'aspect-[16/10]'} />
            )}

            <div
              className={`absolute inset-x-0 bottom-0 p-5 sm:p-7 ${
                collection.image ? 'text-white' : 'text-stone-900 dark:text-stone-100'
              }`}
            >
              <h3 className="font-serif text-2xl wrap-break-word sm:text-3xl">
                {collection.title}
              </h3>
              {collection.subtitle && (
                <p
                  className={`mt-1 max-w-prose text-sm ${
                    collection.image ? 'text-white/85' : 'text-stone-600 dark:text-smoke'
                  }`}
                >
                  {collection.subtitle}
                </p>
              )}
              {/* Not a nested <a> — the whole card is already the link. This is
                  the affordance that says so, and it is `aria-hidden` because a
                  screen reader has already been given the card's own name. */}
              <span
                aria-hidden
                className="mt-3 inline-block border-b border-current pb-0.5 text-xs font-medium tracking-[0.14em] uppercase"
              >
                {dict.collections.shopCta}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  )
}
