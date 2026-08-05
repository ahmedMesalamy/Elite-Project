import type { MetadataRoute } from 'next'

import { SERVER_URL } from '@/lib/server-url'

const BASE = SERVER_URL.replace(/\/+$/, '')

/**
 * What crawlers should and shouldn't fetch.
 *
 * The disallowed paths are not secrets — the account area is protected by auth
 * regardless — they are pages with nothing to index: a cart is empty without
 * the visitor's own storage, an order confirmation belongs to one purchase, and
 * /admin and /api answer to staff and to JavaScript, not to readers. Keeping
 * crawlers off them spends the crawl budget on products instead.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin', '/api/', '/checkout-session', '/cart-revalidate', '/stripe-webhook'],
    },
    sitemap: `${BASE}/sitemap.xml`,
  }
}
