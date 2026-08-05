import Image from 'next/image'
import Link from 'next/link'

import { type Locale, getDictionary, withLocale } from '@/i18n'
import type { Product } from '@/payload-types'
import { WishlistButton } from '@/components/wishlist/WishlistButton'
import { formatPrice } from '@/lib/format'
import { getFirstImage } from '@/lib/media'

export function ProductCard({
  product,
  lang,
  priority = false,
}: {
  product: Product
  lang: Locale
  /**
   * Set on the cards in the first grid row. One of those images is the Largest
   * Contentful Paint on the shop page, and Next.js lazy-loads `fill` images by
   * default — which delays the very thing the page is measured on, and logs a
   * warning saying so. Everything below the fold keeps the lazy default.
   */
  priority?: boolean
}) {
  const image = getFirstImage(product)
  const variants = product.variants ?? []
  const colorCount = new Set(variants.map((variant) => variant.color)).size
  const dict = getDictionary(lang)
  // Nothing in any size or colour is left. Worth saying on the card: the grid
  // otherwise looks identical to an in-stock product until you open it.
  const soldOut = variants.length > 0 && variants.every((variant) => variant.stock < 1)

  return (
    // The save button sits alongside the link rather than inside it: a <button>
    // nested in an <a> is invalid, and either the card navigates when you meant
    // to save or the heart swallows clicks meant for the card.
    <div className="group relative">
      <WishlistButton
        productId={product.id}
        // Logical inset so it lands top-right in English and top-left in Arabic.
        className="absolute end-2 top-2 z-10 bg-white/80 backdrop-blur dark:bg-stone-950/70"
      />
      <Link href={withLocale(lang, `/products/${product.slug}`)} className="block">
        <div className="relative aspect-4/5 overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-900">
          {soldOut && (
            <span className="absolute start-2 top-2 z-10 rounded-sm bg-stone-900/85 px-2 py-1 text-xs tracking-wide text-white uppercase backdrop-blur dark:bg-stone-100/90 dark:text-stone-900">
              {dict.product.soldOut}
            </span>
          )}
          {image ? (
            <Image
              src={image.url}
              alt={image.alt}
              fill
              sizes="(min-width: 1280px) 22vw, (min-width: 640px) 30vw, 50vw"
              priority={priority}
              className={`object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                soldOut ? 'opacity-60' : ''
              }`}
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-stone-400 dark:text-antique">
              {dict.common.noImage}
            </div>
          )}
        </div>
        <div className="mt-3 flex items-baseline justify-between gap-2 sm:gap-3">
          {/* `min-w-0` lets a long title wrap instead of forcing the row wider
              than the card — at two columns on a phone there is no slack. */}
          <h3 className="min-w-0 text-sm font-medium wrap-break-word text-stone-900 dark:text-stone-100">
            {product.title}
          </h3>
          <p className="shrink-0 text-sm text-stone-600 dark:text-antique">
            {formatPrice(product.price, lang)}
          </p>
        </div>
        {colorCount > 0 && (
          <p className="mt-0.5 text-xs text-stone-400 dark:text-antique">
            {dict.product.colorCount(colorCount)}
          </p>
        )}
      </Link>
    </div>
  )
}
