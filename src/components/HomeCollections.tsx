import {
  CollectionCardRow,
  CollectionSpotlight,
  CollectionSplitBanner,
} from '@/components/CollectionCards'
import { CollectionCarousel } from '@/components/CollectionCarousel'
import { CollectionHeading } from '@/components/CollectionHeading'
import { ProductCard } from '@/components/ProductCard'
import { ProductGrid } from '@/components/ProductGrid'
import { getDictionary, type Locale } from '@/i18n'
import type { HomeCollection } from '@/lib/collections'
import type { LayoutSettings } from '@/lib/layout'

/**
 * Everything the home page shows between the hero and the catalogue, in the
 * order the shop arranged it.
 *
 * Each collection carries its own treatment, so this walks the list once and
 * dispatches. The only wrinkle is the photo cards: a card is meant to sit
 * beside its neighbours and be compared with them, which stops being true the
 * moment a carousel is dropped between two of them. So consecutive cards are
 * gathered into runs and each run gets one grid — two cards with a carousel
 * between them become two rows of one, which is the honest reading of what the
 * editor arranged.
 *
 * A `grid` or `carousel` collection with no products in it renders nothing at
 * all, on the same grounds the featured row does: a shop can put a collection
 * up before choosing its products, and a heading over a blank strip is worse
 * than no heading.
 */
export function HomeCollections({
  collections,
  lang,
  layout,
  /** False when the featured row is already above this, and has claimed the eager loads. */
  leading,
}: {
  collections: HomeCollection[]
  lang: Locale
  layout: LayoutSettings
  leading: boolean
}) {
  if (collections.length === 0) return null

  const dict = getDictionary(lang)
  const blocks: React.ReactNode[] = []
  /** The run of photo cards being accumulated, flushed on the next non-card. */
  let run: HomeCollection[] = []
  /** How many split banners have been drawn, so the next one can mirror the last. */
  let banners = 0

  const flush = () => {
    if (run.length === 0) return
    const cards = run
    run = []
    blocks.push(
      <CollectionCardRow
        key={`cards-${cards[0]!.id}`}
        collections={cards}
        lang={lang}
        priority={leading && blocks.length === 0}
      />,
    )
  }

  for (const collection of collections) {
    if (collection.style === 'card') {
      run.push(collection)
      continue
    }
    flush()
    const first = leading && blocks.length === 0

    if (collection.style === 'banner' || collection.style === 'spotlight') {
      blocks.push(
        <section
          key={collection.id}
          className="mt-10 sm:mt-14"
          aria-label={dict.collections.sectionLabel}
        >
          {collection.style === 'banner' ? (
            <CollectionSplitBanner
              collection={collection}
              lang={lang}
              // Alternates down the page, counted over banners only so that a
              // card row or a carousel between two of them does not silently
              // put the photograph back on the side it was last time.
              flipped={banners++ % 2 === 1}
              priority={first}
            />
          ) : (
            <CollectionSpotlight collection={collection} lang={lang} priority={first} />
          )}
        </section>,
      )
      continue
    }

    if (collection.products.length === 0) continue

    // Both product styles draw the same cards, in the shop's chosen density and
    // card treatment, so a merchandised row reads as the same shop rather than
    // as a widget bolted onto it.
    const cards = collection.products.map((product, index) => (
      <ProductCard
        key={product.id}
        product={product}
        lang={lang}
        // Only in the first block on the page, and only the first two: any
        // further and the row competes with the hero image above it.
        priority={first && index < 2}
        look={layout}
      />
    ))

    blocks.push(
      <section key={collection.id} className="mt-10 sm:mt-14">
        <CollectionHeading
          title={collection.title}
          subtitle={collection.subtitle}
          slug={collection.slug}
          lang={lang}
        />
        {collection.style === 'carousel' ? (
          <CollectionCarousel
            autoplay={collection.autoplay}
            motion={collection.motion}
            size={collection.size}
            autoplaySeconds={collection.autoplaySeconds}
            labels={{
              region: collection.title,
              previous: dict.collections.previous,
              next: dict.collections.next,
              pause: dict.collections.pause,
              play: dict.collections.play,
            }}
          >
            {cards}
          </CollectionCarousel>
        ) : (
          <ProductGrid density={layout.productGrid}>{cards}</ProductGrid>
        )}
      </section>,
    )
  }

  flush()
  return <>{blocks}</>
}
