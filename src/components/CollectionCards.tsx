import Image from 'next/image'
import Link from 'next/link'

import { getDictionary, type Locale, withLocale } from '@/i18n'
import type { CollectionCard as CollectionCardData } from '@/lib/collections'

/**
 * The three photo treatments a collection can wear on the home page.
 *
 * They started as one shape at two widths, which was the mistake: a card and a
 * "full-width banner" built from the same picture-with-words-on-it read as the
 * same object twice, and a home page using both looked like it was repeating
 * itself rather than offering variety. Each is now a different construction.
 *
 *   - `CollectionPhotoCard` — the compact tile. Words over the foot of the
 *     photograph, under a gradient. Shares a row.
 *   - `CollectionSplitBanner` — photograph one side, words the other, on the
 *     page's own surface. Nothing overlaps, which is the whole difference.
 *   - `CollectionSpotlight` — one wide photograph with the words centred on it,
 *     set large. The one a shop uses once.
 *
 * All three degrade the same way without a photograph, and all three degrade
 * deliberately rather than breaking: a shop can put a collection up before it
 * has a picture for it, and the layout should hold in the meantime.
 */

/** Shared by all three: the small uppercase call to action. */
const CTA_CLASS = 'text-xs font-medium tracking-[0.14em] uppercase'

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

/**
 * The compact tile: a 16:10 photograph with the collection's name over the
 * bottom of it.
 *
 * The image is the card — the copy sits on top of it under a gradient rather
 * than beside it, which is what keeps a row of these looking like a shop front
 * instead of a row of blog posts. A lone card is widened on its own account: a
 * single tile floating in half the page reads as something that failed to load.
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

  return (
    <Link
      href={withLocale(lang, `/collections/${collection.slug}`)}
      className="group relative block overflow-hidden rounded-card bg-stone-100 dark:bg-stone-900"
    >
      {collection.image ? (
        <>
          <div className={wide ? 'aspect-[21/9] sm:aspect-[3/1]' : 'aspect-[16/10]'}>
            <Image
              src={collection.image.url}
              alt={collection.image.alt}
              fill
              // A lone card spans the content column; the others are half of it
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
          className={`mt-3 inline-block border-b border-current pb-0.5 ${CTA_CLASS}`}
        >
          {dict.collections.shopCta}
        </span>
      </div>
    </Link>
  )
}

/* -------------------------------------------------------------------------- */
/* Split banner                                                               */
/* -------------------------------------------------------------------------- */

/**
 * Photograph on one side, words on the other.
 *
 * The one shape here with no text over the image at all, and that is the point:
 * the copy sits on the page's own surface, at its normal contrast, with a real
 * button under it. Nothing has to fight a photograph for legibility, so the
 * subtitle can be longer than a card's and still be read.
 *
 * The image side alternates with `flipped`, which the caller sets from the
 * banner's position. Two of these stacked with the photograph on the same side
 * both times looks like a template; alternating them looks like a layout.
 *
 * Below `md` it stacks — photograph above, words below — because a split at
 * phone width gives each half about a hundred and fifty pixels and neither is
 * usable.
 */
export function CollectionSplitBanner({
  collection,
  lang,
  flipped,
  priority,
}: {
  collection: CollectionCardData
  lang: Locale
  flipped: boolean
  priority: boolean
}) {
  const dict = getDictionary(lang)

  return (
    <Link
      href={withLocale(lang, `/collections/${collection.slug}`)}
      className="group grid overflow-hidden rounded-card border border-stone-200 md:grid-cols-2 dark:border-line"
    >
      {collection.image ? (
        <div
          className={`relative aspect-[16/10] md:aspect-auto md:min-h-[22rem] ${
            // `order` rather than `direction`, so the flip is purely visual and
            // the reading order stays picture-then-words for a screen reader.
            flipped ? 'md:order-2' : ''
          }`}
        >
          <Image
            src={collection.image.url}
            alt={collection.image.alt}
            fill
            sizes="(min-width: 768px) 50vw, 100vw"
            priority={priority}
            unoptimized={collection.image.isVector}
            className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </div>
      ) : (
        // No photograph: the copy panel takes the whole width rather than
        // sitting beside an empty grey rectangle explaining nothing.
        <div className="hidden" />
      )}

      <div className="flex flex-col justify-center gap-3 bg-surface p-6 sm:p-10 md:p-12">
        <h3 className="font-serif text-2xl wrap-break-word text-stone-900 sm:text-3xl md:text-4xl dark:text-stone-50">
          {collection.title}
        </h3>
        {collection.subtitle && (
          <p className="max-w-prose text-sm text-stone-500 sm:text-base dark:text-smoke">
            {collection.subtitle}
          </p>
        )}
        {/* Styled as a button but rendered as a span — the whole panel is
            already inside the link, and a button inside an anchor is neither
            valid nor operable. `aria-hidden` for the same reason the card's
            underline is: the link has already been named. */}
        <span
          aria-hidden
          className={`mt-2 inline-flex w-fit rounded-control btn-primary px-6 py-3 ${CTA_CLASS}`}
        >
          {dict.collections.shopCta}
        </span>
      </div>
    </Link>
  )
}

/* -------------------------------------------------------------------------- */
/* Spotlight                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * One wide photograph with the collection's name centred on it, set large.
 *
 * The loudest of the three, and the only one that centres anything — which is
 * what separates it from the card at a glance, before the difference in height
 * registers. Taller than the card's crop on every screen, so the photograph is
 * a scene rather than a strip.
 *
 * The scrim is a full wash rather than the card's bottom-weighted gradient,
 * because the copy is in the middle of the frame where a gradient anchored to
 * the foot would leave it unprotected.
 */
export function CollectionSpotlight({
  collection,
  lang,
  priority,
}: {
  collection: CollectionCardData
  lang: Locale
  priority: boolean
}) {
  const dict = getDictionary(lang)

  return (
    <Link
      href={withLocale(lang, `/collections/${collection.slug}`)}
      className="group relative flex items-center justify-center overflow-hidden rounded-card bg-stone-100 dark:bg-stone-900"
    >
      <div className="aspect-[4/3] w-full sm:aspect-[16/9] lg:aspect-[21/9]">
        {collection.image && (
          <Image
            src={collection.image.url}
            alt={collection.image.alt}
            fill
            sizes="(min-width: 1024px) 1024px, 100vw"
            priority={priority}
            unoptimized={collection.image.isVector}
            className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
          />
        )}
      </div>

      {collection.image && (
        <div
          aria-hidden
          className="absolute inset-0 bg-black/45 transition-colors group-hover:bg-black/50"
        />
      )}

      <div
        className={`absolute inset-0 flex flex-col items-center justify-center gap-3 p-6 text-center sm:p-10 ${
          collection.image ? 'text-white' : 'text-stone-900 dark:text-stone-100'
        }`}
      >
        <h3 className="font-serif text-3xl wrap-break-word sm:text-5xl lg:text-6xl">
          {collection.title}
        </h3>
        {collection.subtitle && (
          <p
            className={`max-w-prose text-sm sm:text-base ${
              collection.image ? 'text-white/90' : 'text-stone-600 dark:text-smoke'
            }`}
          >
            {collection.subtitle}
          </p>
        )}
        <span
          aria-hidden
          className={`mt-2 rounded-control px-6 py-3 ${CTA_CLASS} ${
            // A solid light button on a photograph, in both themes — it is
            // reading against the scrim, not against the page, so the brand
            // accent would be the wrong thing to follow here.
            collection.image ? 'bg-white text-stone-900' : 'btn-primary'
          }`}
        >
          {dict.collections.shopCta}
        </span>
      </div>
    </Link>
  )
}

/* -------------------------------------------------------------------------- */

/**
 * A run of neighbouring photo cards, sharing a grid.
 *
 * A run rather than "all of them", because the home page can interleave these
 * with banners and rows of products: two cards separated by a carousel are not
 * a set and should not be lined up as one. The caller decides what counts as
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
