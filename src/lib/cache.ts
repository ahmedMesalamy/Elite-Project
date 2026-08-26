import { revalidateTag, updateTag } from 'next/cache'

/**
 * Cache tags for the storefront's catalogue reads.
 *
 * Every storefront page is rendered on demand — the root layout reads a cookie
 * for the theme and the header reads the auth cookie, so nothing can be a
 * static shell. That is fine for the HTML, which is cheap, but it meant every
 * single page view re-queried Postgres for the same catalogue that changes a
 * few times a day.
 *
 * So the *data* is cached rather than the page. Reads go through the Next data
 * cache keyed by these tags, and the collections drop the matching tag whenever
 * an editor saves — so a price change is live on the next request rather than
 * whenever a timer happens to expire.
 */
export const CACHE_TAGS = {
  products: 'products',
  categories: 'categories',
  media: 'media',
  governorates: 'governorates',
  collections: 'collections',
  siteSettings: 'site-settings',
} as const

export type CacheTag = (typeof CACHE_TAGS)[keyof typeof CACHE_TAGS]

/**
 * A backstop lifetime, in seconds, for entries whose tag is never dropped.
 *
 * Invalidation is by tag and should be immediate; this only covers the case
 * where a write happens somewhere that cannot reach `revalidateTag` — a seed
 * script, a direct SQL edit, a restore from backup. Five minutes is short
 * enough that nobody is left looking at a stale price for long, and long
 * enough that the database is not doing the same work for every visitor.
 */
export const CACHE_TTL = 300

/**
 * Drops cache tags from a Payload hook.
 *
 * The `'max'` profile is deliberate. Calling `revalidateTag` with one argument
 * is deprecated in Next 16, and its replacement for immediate expiry —
 * `updateTag` — may only be called from a Server Action. Payload writes arrive
 * from two directions: the admin panel's server functions, and the REST route
 * handler at `/api/[...slug]`, where `updateTag` throws. `'max'` is the form
 * that is valid in both, and marks the tag stale with stale-while-revalidate
 * semantics rather than expiring it outright.
 *
 * The practical cost is that one visitor after a save may be served the
 * previous copy while the fresh one is fetched behind them. Nothing is
 * mispriced by that: the checkout re-reads prices straight from the database,
 * uncached, and the cart already reconciles a price that moved underneath it.
 *
 * `revalidateTag` also needs a Next.js request context at all, and Payload's
 * hooks run from `payload run` scripts and migrations too, where there is none
 * and the call throws — which would abort the write that triggered it. A seed
 * script has no page cache to invalidate anyway, so that failure is swallowed.
 */
export function revalidateTags(...tags: CacheTag[]): void {
  for (const tag of tags) {
    try {
      // Preferred: expires the entry outright, so the very next render is
      // fresh. Only legal inside a Server Action — which is what the admin
      // panel's saves are, and therefore the path that matters most, since it
      // is where a person is watching for their edit to appear.
      updateTag(tag)
    } catch {
      try {
        // Everything else: the REST route handler, where `updateTag` throws.
        // Marks the entry stale instead, costing one stale render.
        revalidateTag(tag, 'max')
      } catch {
        // No request context at all — a script or a migration. Nothing is
        // cached in this process to drop.
      }
    }
  }
}
