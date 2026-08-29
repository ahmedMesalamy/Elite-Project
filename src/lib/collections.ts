import { unstable_cache } from 'next/cache'

import { DEFAULT_LOCALE, type Locale } from '@/i18n/config'
import type { Collection, Product } from '@/payload-types'

import { CACHE_TAGS, CACHE_TTL } from './cache'
import {
  type CarouselMotion,
  type CarouselSize,
  type CollectionStyle,
  HOME_PRODUCT_LIMIT,
  showsProducts,
  toAutoplaySeconds,
  toCarouselMotion,
  toCarouselSize,
  toCollectionStyle,
} from './collection-display'
import { type ResolvedImage, resolveImage } from './media'
import { getPayloadClient } from './payload'

/**
 * Reading the curated collections.
 *
 * Every read here is tagged against three things, not one. A collection page
 * renders its products, so it goes stale when a *product* is repriced or a
 * *media* row is replaced — not only when the collection document itself is
 * edited. Tagging on `collections` alone is the version of this that looks
 * right and quietly serves last week's prices.
 */
const COLLECTION_TAGS = [CACHE_TAGS.collections, CACHE_TAGS.products, CACHE_TAGS.media]

const cached = <A extends unknown[], R>(keyParts: string[], fn: (...args: A) => Promise<R>) =>
  unstable_cache(fn, keyParts, { tags: COLLECTION_TAGS, revalidate: CACHE_TTL })

/**
 * A collection as the storefront renders it: one language, image resolved,
 * products populated.
 *
 * The products keep the order an editor dragged them into, which is the whole
 * point of a collection existing separately from a category — so nothing here
 * re-sorts them.
 */
export type ResolvedCollection = {
  id: number
  slug: string
  title: string
  subtitle: string | null
  /** Null when no photo has been uploaded — callers render type instead. */
  image: ResolvedImage | null
  products: Product[]
}

/**
 * The card version: everything needed to draw the home-page tile, with no
 * products attached.
 *
 * Separate from `ResolvedCollection` because the home page draws several of
 * these and needs none of their products — populating them would be a join per
 * card for data nothing renders.
 */
export type CollectionCard = Omit<ResolvedCollection, 'products'>

const toCard = (doc: Collection): CollectionCard => ({
  id: doc.id,
  slug: doc.slug,
  title: doc.title,
  subtitle: doc.subtitle?.trim() ? doc.subtitle.trim() : null,
  image: resolveImage(doc.image, doc.title),
})

/** Narrows the relationship field, which holds ids at depth 0 and docs above it. */
const populatedProducts = (doc: Collection): Product[] =>
  (doc.products ?? []).filter((entry): entry is Product => typeof entry === 'object')

const resolve = (doc: Collection): ResolvedCollection => ({
  ...toCard(doc),
  products: populatedProducts(doc),
})

/* -------------------------------------------------------------------------- */

/**
 * A collection as it appears on the home page: the card, plus how it wants to
 * be drawn and — only for the styles that need them — its products.
 *
 * `products` is empty for `card` and `banner`, and that is not a missing value
 * to guard against: those two draw a photograph and never had any use for the
 * products. See `readHomeCollections` for why they are never even fetched.
 */
export type HomeCollection = CollectionCard & {
  style: CollectionStyle
  /** The four below are only meaningful for `carousel`. */
  autoplay: boolean
  motion: CarouselMotion
  size: CarouselSize
  autoplaySeconds: number
  products: Product[]
}

async function readHomeCollections(locale: Locale): Promise<HomeCollection[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'collections',
    where: { showOnHome: { equals: true } },
    // `depth: 1` populates the image and nothing else. The products stay as ids
    // here even for the styles that draw them — see below.
    depth: 1,
    limit: 12,
    locale,
    sort: ['homeOrder', '-updatedAt'],
  })

  const entries: HomeCollection[] = docs.map((doc) => ({
    ...toCard(doc),
    style: toCollectionStyle(doc.homeStyle, 'card'),
    autoplay: doc.homeAutoplay !== false,
    motion: toCarouselMotion(doc.homeCarouselMotion, 'step'),
    size: toCarouselSize(doc.homeCarouselSize, 'standard'),
    autoplaySeconds: toAutoplaySeconds(doc.homeAutoplaySeconds),
    products: [],
  }))

  /**
   * Products are fetched in a second pass, for only the collections that draw
   * them.
   *
   * The obvious version — one `depth: 2` query for everything — makes a home
   * page of photo cards join every product in every collection and then every
   * image on every one of those products, to render none of them. Since the
   * style is a column on the row we have just read, the set that actually needs
   * products is known before the expensive query is made, and a shop using only
   * the photo styles never makes it at all.
   */
  const needing = entries.filter((entry) => showsProducts(entry.style))
  if (needing.length === 0) return entries

  const { docs: withProducts } = await payload.find({
    collection: 'collections',
    where: { id: { in: needing.map((entry) => entry.id) } },
    // `depth: 2` so each product arrives with its own images populated — a
    // product card cannot be drawn without them.
    depth: 2,
    limit: needing.length,
    locale,
  })

  const limits = new Map(
    docs.map((doc) => [
      doc.id,
      typeof doc.homeProductLimit === 'number' && doc.homeProductLimit > 0
        ? doc.homeProductLimit
        : HOME_PRODUCT_LIMIT.default,
    ]),
  )
  const byId = new Map(
    withProducts.map((doc) => [doc.id, populatedProducts(doc).slice(0, limits.get(doc.id))]),
  )

  return entries.map((entry) =>
    byId.has(entry.id) ? { ...entry, products: byId.get(entry.id) ?? [] } : entry,
  )
}

/**
 * The collections that have asked for a place on the home page, in the order
 * they asked for it.
 *
 * Empty for a shop that has created none, or ticked none — the home page then
 * renders nothing at all rather than an empty row with a heading over it.
 */
export const getHomeCollections = unstable_cache(readHomeCollections, ['home-collections'], {
  tags: COLLECTION_TAGS,
  revalidate: CACHE_TTL,
})

async function readCollectionById(
  id: number,
  locale: Locale,
  limit?: number,
): Promise<ResolvedCollection | null> {
  const payload = await getPayloadClient()
  const doc = await payload.findByID({
    collection: 'collections',
    id,
    // `depth: 2` so each product arrives with its own images populated — a
    // product card cannot be drawn without them.
    depth: 2,
    locale,
    disableErrors: true,
  })
  if (!doc) return null

  const resolved = resolve(doc)
  // Trimming here rather than in the query because the order is the editor's:
  // Payload has no way to fetch "the first eight of this relationship" while
  // preserving the arrangement, so the whole list comes back and the home page
  // takes the front of it.
  return limit ? { ...resolved, products: resolved.products.slice(0, limit) } : resolved
}

/** One collection by id, for the home page's featured row. Null if it is gone. */
export const getCollectionById = cached(
  ['collection-by-id'],
  readCollectionById,
) as typeof readCollectionById

async function readCollectionBySlug(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): Promise<ResolvedCollection | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'collections',
    where: { slug: { equals: slug } },
    depth: 2,
    limit: 1,
    locale,
  })
  return docs[0] ? resolve(docs[0]) : null
}

/** One collection by its URL slug, for its own page. */
export const getCollectionBySlug = cached(
  ['collection-by-slug'],
  readCollectionBySlug,
) as typeof readCollectionBySlug
