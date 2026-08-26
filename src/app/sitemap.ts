import type { MetadataRoute } from 'next'

import { LOCALES, withLocale } from '@/i18n'
import { getPayloadClient } from '@/lib/payload'
import { SERVER_URL } from '@/lib/server-url'

const BASE = SERVER_URL.replace(/\/+$/, '')

/**
 * Rendered per request, not at build time.
 *
 * Next prerenders `sitemap.ts` by default, which means `next build` opens a
 * Payload connection — and therefore needs `PAYLOAD_SECRET` and a reachable
 * `DATABASE_URL` — before a single visitor exists. That holds locally, where
 * `.env` and the Docker Postgres are both to hand, and fails everywhere it is
 * built somewhere other than where it runs: the build box has no database, the
 * secret is a runtime concern, and the whole build dies on one XML file.
 *
 * A sitemap is also the worst possible thing to freeze at build time. It is a
 * list of every product, so baking it means the catalogue as it stood the
 * moment the image was cut — a product added after deploy stays invisible to
 * crawlers until something unrelated triggers a rebuild.
 *
 * Rendering on demand fixes both. The cost is one query per fetch, and the
 * only things fetching it are search engines, a few times a day.
 */
export const dynamic = 'force-dynamic'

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

  const [products, categories, collections] = await Promise.all([
    payload.find({ collection: 'products', depth: 0, limit: 1000, sort: '-updatedAt' }),
    payload.find({ collection: 'categories', depth: 0, limit: 200 }),
    payload.find({ collection: 'collections', depth: 0, limit: 200 }),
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
    // Collections are pages in their own right rather than a filtered view, and
    // they are the ones with a name worth searching for — "elite summer sale".
    ...collections.docs.map((collection) =>
      entry(`/collections/${collection.slug}`, collection.updatedAt),
    ),
    ...products.docs.map((product) => entry(`/products/${product.slug}`, product.updatedAt)),
  ]
}
