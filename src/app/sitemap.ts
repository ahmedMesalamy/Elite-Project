import type { MetadataRoute } from 'next'

import { LOCALES, withLocale } from '@/i18n'
import { getPayloadClient } from '@/lib/payload'
import { SERVER_URL } from '@/lib/server-url'

const BASE = SERVER_URL.replace(/\/+$/, '')

/**
 * The sitemap, covering both languages.
 *
 * Every entry carries `alternates.languages`, which is what tells a search
 * engine that /en/products/x and /ar/products/x are one product in two
 * languages rather than duplicate pages competing with each other.
 *
 * Only pages worth landing on are listed: the cart, the account area and the
 * checkout return page are all either private or meaningless without state, and
 * robots.ts asks crawlers to skip them.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const payload = await getPayloadClient()

  const [products, categories] = await Promise.all([
    payload.find({ collection: 'products', depth: 0, limit: 1000, sort: '-updatedAt' }),
    payload.find({ collection: 'categories', depth: 0, limit: 200 }),
  ])

  const entry = (path: string, lastModified?: string | Date): MetadataRoute.Sitemap[number] => ({
    url: `${BASE}${withLocale(LOCALES[0], path)}`,
    lastModified,
    alternates: {
      languages: Object.fromEntries(
        LOCALES.map((locale) => [locale, `${BASE}${withLocale(locale, path)}`]),
      ),
    },
  })

  return [
    entry('/'),
    // Category listings are just the shop with a filter applied, but they are
    // the pages people search for ("elite hoodies"), so they are worth listing.
    ...categories.docs.map((category) => entry(`/?category=${category.slug}`, category.updatedAt)),
    ...products.docs.map((product) => entry(`/products/${product.slug}`, product.updatedAt)),
  ]
}
