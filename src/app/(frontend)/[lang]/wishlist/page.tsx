'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'
import { useLayout } from '@/components/layout/LayoutProvider'
import { ProductCard } from '@/components/ProductCard'
import { ProductGrid } from '@/components/ProductGrid'
import { useWishlist } from '@/components/wishlist/WishlistProvider'
import type { Product } from '@/payload-types'

/**
 * The saved products.
 *
 * The list of ids lives in the browser, so this page has to be a Client
 * Component — but the products themselves are fetched fresh from the API in the
 * active locale rather than read from storage. That keeps titles translated and
 * prices honest, and it means a product deleted in the admin panel disappears
 * from here instead of lingering as an unclickable card.
 */
export default function WishlistPage() {
  const { ids, hydrated, keepOnly } = useWishlist()
  const { dict, locale, href } = useI18n()
  const layout = useLayout()
  const [fetched, setFetched] = useState<Product[] | null>(null)

  // An empty list needs no request, so the result is derived rather than stored.
  // Writing it into state from the effect body would be a synchronous setState
  // during render — a cascading render React (and this repo's lint) rejects.
  const products = ids.length === 0 ? [] : fetched

  useEffect(() => {
    if (!hydrated || ids.length === 0) return

    const controller = new AbortController()

    const query = new URLSearchParams({
      'where[id][in]': ids.join(','),
      locale,
      depth: '1', // populate the images so ProductCard can render them
      limit: String(ids.length),
    })

    fetch(`/api/products?${query}`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('failed'))))
      .then((data: { docs?: Product[] }) => {
        const docs = data.docs ?? []
        // Anything the API didn't return no longer exists — forget it, so the
        // count in the header matches what's actually on this page.
        keepOnly(docs.map((product) => product.id))
        // Restore the shopper's own order: the API sorts by its own rules,
        // while the list reads most-recently-saved last.
        setFetched(ids.flatMap((id) => docs.filter((product) => product.id === id)))
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.name === 'AbortError') return
        setFetched([])
      })

    return () => controller.abort()
  }, [ids, hydrated, locale, keepOnly])

  if (!hydrated || products === null) {
    return (
      <p className="py-24 text-center text-stone-400 dark:text-smoke">{dict.wishlist.loading}</p>
    )
  }

  if (products.length === 0) {
    return (
      <div className="py-24 text-center">
        <h1 className="font-serif text-3xl text-stone-900 dark:text-stone-50">
          {dict.wishlist.emptyHeading}
        </h1>
        <p className="mt-3 text-stone-500 dark:text-smoke">{dict.wishlist.emptyBody}</p>
        <Link
          href={href()}
          className="mt-8 inline-block rounded-control bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
        >
          {dict.common.continueShopping}
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-stone-200 pb-3 dark:border-line">
        <h1 className="font-serif text-2xl text-stone-900 sm:text-3xl dark:text-stone-50">
          {dict.wishlist.heading}
        </h1>
        <p className="text-sm text-stone-500 dark:text-smoke">
          {dict.home.itemCount(products.length)}
        </p>
      </div>

      <ProductGrid density={layout.productGrid}>
        {products.map((product, index) => (
          <ProductCard
            key={product.id}
            product={product}
            lang={locale}
            // Same reasoning as the shop grid: the widest breakpoint shows four
            // per row, and one of them is the LCP image.
            priority={index < 4}
            cardStyle={layout.productCard}
            imageFit={layout.imageFit}
          />
        ))}
      </ProductGrid>
    </div>
  )
}
