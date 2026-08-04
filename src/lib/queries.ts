import type { Where } from 'payload'

import { DEFAULT_LOCALE, type Locale } from '@/i18n/config'
import type { Category, Product } from '@/payload-types'

import type { ProductFilters } from './filters'
import { getPayloadClient } from './payload'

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
export async function getProducts(
  filters?: ProductFilters,
  locale: Locale = DEFAULT_LOCALE,
): Promise<Product[]> {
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
      or: [
        { title: { like: filters.search } },
        { description: { like: filters.search } },
      ],
    })
  }
  if (filters?.sizes.length) and.push({ 'variants.size': { in: filters.sizes } })
  if (filters?.colors.length) and.push({ 'variants.color': { in: filters.colors } })

  const { docs } = await payload.find({
    collection: 'products',
    depth: 1,
    limit: 100,
    sort: '-createdAt',
    where: and.length ? { and } : {},
    locale,
  })
  return docs
}

/** A single product by its URL slug, or null if none matches. */
export async function getProductBySlug(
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

export type FilterOptions = {
  categories: Category[]
  sizes: string[]
  colors: string[]
}

/** The set of categories / sizes / colors available to filter by. */
export async function getFilterOptions(locale: Locale = DEFAULT_LOCALE): Promise<FilterOptions> {
  const payload = await getPayloadClient()
  const [categoriesResult, productsResult] = await Promise.all([
    // Sorting by a localized title sorts within the requested locale, so the
    // Arabic list is alphabetical in Arabic rather than following English order.
    payload.find({ collection: 'categories', limit: 100, sort: 'title', locale }),
    payload.find({ collection: 'products', depth: 0, limit: 200, locale }),
  ])

  const sizeSet = new Set<string>()
  const colorSet = new Set<string>()
  for (const product of productsResult.docs) {
    for (const variant of product.variants ?? []) {
      sizeSet.add(variant.size)
      colorSet.add(variant.color)
    }
  }

  return {
    categories: categoriesResult.docs,
    sizes: [...sizeSet].sort((a, b) => SIZE_ORDER.indexOf(a) - SIZE_ORDER.indexOf(b)),
    colors: [...colorSet].sort(),
  }
}
