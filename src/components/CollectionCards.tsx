import Image from 'next/image'
import Link from 'next/link'

import { getDictionary, type Locale, withLocale } from '@/i18n'
import type { CollectionCard as CollectionCardData } from '@/lib/collections'

/**
 * The photo cards that send shoppers into a collection — "Summer sale",
 * "Best sellers".
 *
 * The image is the card: the copy sits on top of it under a gradient rather
 * than beside it, which is what keeps a row of these looking like a shop front
 * instead of a row of blog posts. Without an image the same card renders as
 * type on a plain panel — a shop can put a collection up before it has a
 * photograph for it, and the layout should not fall apart in the meantime.
 *
 * Two widths, and the difference is now an editor's choice rather than an
 * inference. A `card` shares a row with its neighbours; a `banner` takes the
 * whole width whatever else is on the page. The one automatic case left is a
 * lone card, which is widened on its own account: a single tile floating in
 * half the page reads as something that failed to load.
 */
export function CollectionPhotoCard({
  collection,
  lang,
  wide,
  priority,
}: {
  collection: CollectionCardData
  lang: Locale
  wide: boolean
  priority: boolean
}) {
  const dict = getDictionary(lang)
  const frame = wide ? 'aspect-[21/9] sm:aspect-[3/1]' : 'aspect-[16/10]'

  return (
    <Link
      href={withLocale(lang, `/collections/${collection.slug}`)}
      className="group relative block overflow-hidden rounded-card bg-stone-100 dark:bg-stone-900"
    >
      {collection.image ? (
        <>
          <div className={frame}>
            <Image
              src={collection.image.url}
              alt={collection.image.alt}
              fill
              // A wide card spans the content column; a narrow one is half of it
              // above `md`. Getting this wrong is the difference between a
              // 1600px file and a 700px one.
              sizes={wide ? '(min-width: 1024px) 1024px, 100vw' : '(min-width: 768px) 50vw, 100vw'}
              priority={priority}
              unoptimized={collection.image.isVector}
              className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          </div>
          {/* Fixed dark scrim rather than a theme-aware one: the text on top is
              white in both themes because it sits on a photograph, not on the
              page. */}
          <div
            aria-hidden
            className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent"
          />
        </>
      ) : (
        <div className={wide ? 'aspect-[21/9] sm:aspect-[4/1]' : 'aspect-[16/10]'} />
      )}

      <div
        className={`absolute inset-x-0 bottom-0 p-5 sm:p-7 ${
          collection.image ? 'text-white' : 'text-stone-900 dark:text-stone-100'
        }`}
      >
        <h3 className="font-serif text-2xl wrap-break-word sm:text-3xl">{collection.title}</h3>
        {collection.subtitle && (
          <p
            className={`mt-1 max-w-prose text-sm ${
              collection.image ? 'text-white/85' : 'text-stone-600 dark:text-smoke'
            }`}
          >
            {collection.subtitle}
          </p>
        )}
        {/* Not a nested <a> — the whole card is already the link. This is the
            affordance that says so, and it is `aria-hidden` because a screen
            reader has already been given the card's own name. */}
        <span
          aria-hidden
          className="mt-3 inline-block border-b border-current pb-0.5 text-xs font-medium tracking-[0.14em] uppercase"
        >
          {dict.collections.shopCta}
        </span>
      </div>
    </Link>
  )
}

/**
 * A run of neighbouring photo cards, sharing a grid.
 *
 * A run rather than "all of them", because the home page can now interleave
 * these with rows of products: two cards separated by a carousel are not a set
 * and should not be lined up as one. The caller decides what counts as
 * adjacent — see `HomeCollections`.
 */
export function CollectionCardRow({
  collections,
  lang,
  priority,
}: {
  collections: CollectionCardData[]
  lang: Locale
  priority: boolean
}) {
  if (collections.length === 0) return null
  const dict = getDictionary(lang)
  const single = collections.length === 1

  return (
    <section className="mt-10 sm:mt-14" aria-label={dict.collections.sectionLabel}>
      <div className={single ? '' : 'grid gap-4 sm:gap-6 md:grid-cols-2'}>
        {collections.map((collection, index) => (
          <CollectionPhotoCard
            key={collection.id}
            collection={collection}
            lang={lang}
            wide={single}
            // Only the first, and only when the caller says this row is high
            // enough up the page to be worth an eager load.
            priority={priority && index === 0}
          />
        ))}
      </div>
    </section>
  )
}
