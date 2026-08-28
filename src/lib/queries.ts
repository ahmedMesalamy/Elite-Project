import { unstable_cache } from 'next/cache'
import type { Where } from 'payload'

import { DEFAULT_LOCALE, type Locale } from '@/i18n/config'
import type { Category, Product } from '@/payload-types'

import { CACHE_TAGS, CACHE_TTL } from './cache'
import { PAGE_SIZE, SORT_OPTIONS, type ProductFilters } from './filters'
import { getPayloadClient } from './payload'

/**
 * Everything a product read touches, so any of them being edited drops it.
 *
 * `depth: 1` populates images and categories into the product, which means a
 * cached product page is stale if the media row or the category name changes,
 * not only if the product does.
 */
const PRODUCT_TAGS = [CACHE_TAGS.products, CACHE_TAGS.categories, CACHE_TAGS.media]

/**
 * `unstable_cache` rather than the `use cache` directive: that directive is
 * part of Cache Components, which is a whole-app rendering mode this project
 * has not opted into (every route would need its cookie access restructured
 * behind Suspense first). Next's own "caching without Cache Components" guide
 * points here for exactly this case, and states that these entries keep working
 * as a separate layer if Cache Components is adopted later — so this is a step
 * toward that migration rather than something to be undone by it.
 */
const cached = <A extends unknown[], R>(
  keyParts: string[],
  fn: (...args: A) => Promise<R>,
  tags: string[],
) => unstable_cache(fn, keyParts, { tags, revalidate: CACHE_TTL })

// Canonical size ordering so filter chips read XS -> XXL, not alphabetical.
const SIZE_ORDER = ['xs', 's', 'm', 'l', 'xl', 'xxl']

/**
 * Products, optionally narrowed by category / size / color.
 *
 * We translate the UI filters into a Payload `where` query so the database does
 * the filtering (not the browser). `depth: 1` populates images + categories.
 *
 * Passing `locale` makes Payload return localized fields (title, description)
 * in that language and scope `like` searches to that language's column, so an
 * Arabic shopper searching Arabic words matches the Arabic copy.
 */
export type ProductPage = {
  products: Product[]
  totalProducts: number
  totalPages: number
  page: number
}

export const getProducts = cached(
  ['products-page'],
  uncachedGetProducts,
  PRODUCT_TAGS,
) as typeof uncachedGetProducts

async function uncachedGetProducts(
  filters?: ProductFilters,
  locale: Locale = DEFAULT_LOCALE,
): Promise<ProductPage> {
  const payload = await getPayloadClient()
  const and: Where[] = []

  if (filters?.category) {
    // Resolve the category slug to its id, then match products linked to it.
    const { docs } = await payload.find({
      collection: 'categories',
      where: { slug: { equals: filters.category } },
      limit: 1,
      depth: 0,
      locale,
    })
    const categoryId = docs[0]?.id
    // If the slug matched nothing, force an empty result rather than ignoring it.
    and.push(categoryId ? { categories: { in: [categoryId] } } : { id: { equals: 0 } })
  }

  if (filters?.search) {
    // `like` maps to a case-insensitive match in Postgres — search title + description.
    and.push({
      or: [{ title: { like: filters.search } }, { description: { like: filters.search } }],
    })
  }
  if (filters?.sizes.length) and.push({ 'variants.size': { in: filters.sizes } })
  if (filters?.colors.length) and.push({ 'variants.color': { in: filters.colors } })

  // Paginated in the database rather than fetched wholesale and sliced: the old
  // `limit: 100` silently hid the 101st product, and raising the number only
  // moves where the cliff is.
  const page = Math.max(1, filters?.page ?? 1)
  const result = await payload.find({
    collection: 'products',
    depth: 1,
    limit: PAGE_SIZE,
    page,
    sort: SORT_OPTIONS[filters?.sort ?? 'newest'],
    where: and.length ? { and } : {},
    locale,
  })

  return {
    products: result.docs,
    totalProducts: result.totalDocs,
    totalPages: result.totalPages,
    page: result.page ?? page,
  }
}

/**
 * A few other products to show under a product page.
 *
 * Prefers products sharing a category, since "more like this" is the only
 * recommendation worth making without behavioural data — and falls back to the
 * newest arrivals so a product filed under nothing still gets a row rather than
 * a blank space. The product itself is always excluded.
 */
export async function getRelatedProducts(
  product: Product,
  locale: Locale = DEFAULT_LOCALE,
  limit = 4,
): Promise<Product[]> {
  const payload = await getPayloadClient()
  const categoryIds = (product.categories ?? []).map((category) =>
    typeof category === 'object' ? category.id : category,
  )

  const query = async (where: Where) => {
    const { docs } = await payload.find({
      collection: 'products',
      depth: 1,
      limit,
      sort: '-createdAt',
      where,
      locale,
    })
    return docs
  }

  const sameCategory = categoryIds.length
    ? await query({
        and: [{ categories: { in: categoryIds } }, { id: { not_equals: product.id } }],
      })
    : []
  if (sameCategory.length >= limit) return sameCategory

  // Top up from the newest products, skipping anything already chosen.
  const chosen = new Set([product.id, ...sameCategory.map((doc) => doc.id)])
  const filler = await query({ id: { not_in: [...chosen] } })

  return [...sameCategory, ...filler].slice(0, limit)
}

/** A single product by its URL slug, or null if none matches. */
export const getProductBySlug = cached(
  ['product-by-slug'],
  uncachedGetProductBySlug,
  PRODUCT_TAGS,
) as typeof uncachedGetProductBySlug

async function uncachedGetProductBySlug(
  slug: string,
  locale: Locale = DEFAULT_LOCALE,
): Promise<Product | null> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'products',
    depth: 1,
    limit: 1,
    where: { slug: { equals: slug } },
    locale,
  })
  return docs[0] ?? null
}

/**
 * Every category, for the footer's shop-by-category column.
 *
 * Deliberately not `getFilterOptions`, which answers the same question about
 * categories and then walks every variant of every product to work out which
 * sizes and colours exist. The footer is on every page of the site and needs
 * none of that — this is one indexed read of one small table, cached against
 * the categories tag, so adding a category in the panel puts it in the footer
 * on the next page view.
 */
async function uncachedGetCategories(locale: Locale = DEFAULT_LOCALE): Promise<Category[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'categories',
    depth: 0,
    // A shop with more categories than this has a navigation problem the footer
    // cannot solve; the cap is here so one bad import cannot put four hundred
    // links at the foot of every page.
    limit: 24,
    // Sorting by a localized title sorts within the requested locale, so the
    // Arabic list is alphabetical in Arabic rather than following English order.
    sort: 'title',
    locale,
  })
  return docs
}

export const getCategories = cached(['categories'], uncachedGetCategories, [
  CACHE_TAGS.categories,
]) as typeof uncachedGetCategories

export type FilterOptions = {
  categories: Category[]
  sizes: string[]
  colors: string[]
}

/** The set of categories / sizes / colors available to filter by. */
export const getFilterOptions = cached(['filter-options'], uncachedGetFilterOptions, [
  CACHE_TAGS.products,
  CACHE_TAGS.categories,
]) as typeof uncachedGetFilterOptions

/**
 * Which sizes and colours actually exist has no shortcut in Payload's query
 * API — there is no DISTINCT — so the variants really do have to be walked.
 *
 * Two things make that acceptable. `select` narrows the read to the variants
 * alone, so Postgres is not also joining the title, description and image rows
 * for every product to answer a question about sizes. And the whole result is
 * cached against the products and categories tags, so this runs when the
 * catalogue is edited rather than on every shop page view.
 *
 * It also now pages to the end instead of stopping at the first 200 products.
 * The old limit silently truncated the filter list: the 201st product's colour
 * simply never appeared as an option, and nothing anywhere said so.
 */
async function uncachedGetFilterOptions(locale: Locale = DEFAULT_LOCALE): Promise<FilterOptions> {
  const payload = await getPayloadClient()

  const categoriesResult = await payload.find({
    collection: 'categories',
    limit: 100,
    // Sorting by a localized title sorts within the requested locale, so the
    // Arabic list is alphabetical in Arabic rather than following English order.
    sort: 'title',
    locale,
  })

  const sizeSet = new Set<string>()
  const colorSet = new Set<string>()

  let page = 1
  let hasNextPage = true
  while (hasNextPage) {
    const result = await payload.find({
      collection: 'products',
      depth: 0,
      limit: 500,
      page,
      // Variants only. Everything else on a product is irrelevant here and
      // costs a join per localized field.
      select: { variants: true },
      pagination: true,
    })

    for (const product of result.docs) {
      for (const variant of product.variants ?? []) {
        sizeSet.add(variant.size)
        colorSet.add(variant.color)
      }
    }

    hasNextPage = Boolean(result.hasNextPage)
    page += 1
  }

  return {
    categories: categoriesResult.docs,
    sizes: [...sizeSet].sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b)),
    colors: [...colorSet].sort(),
  }
}
