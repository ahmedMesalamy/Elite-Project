import Image from 'next/image'
import Link from 'next/link'

import { type Locale, getDictionary, withLocale } from '@/i18n'
import type { Product } from '@/payload-types'
import { ProductPrice } from '@/components/ProductPrice'
import { WishlistButton } from '@/components/wishlist/WishlistButton'
import { getFirstImage } from '@/lib/media'
import { discountPercent, isDiscounted } from '@/lib/pricing'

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
  const onSale = isDiscounted(product.price, product.compareAtPrice)

  return (
    // A white card lifted off the tinted page, rather than a tinted card on a
    // white one. Product shots are cut-outs, so they need a surface — and this
    // way the surface is the brightest thing on the page, which is where the
    // product should be.
    //
    // The save button sits alongside the link rather than inside it: a <button>
    // nested in an <a> is invalid, and either the card navigates when you meant
    // to save or the heart swallows clicks meant for the card.
    <div className="group flex flex-col rounded-lg border border-stone-200/80 bg-surface p-2 transition-shadow hover:shadow-md sm:p-3 dark:border-stone-800">
      {/* A row of its own for the badges and the heart, so neither can ever
          land on the product. Floating the heart over the image was fine on a
          cut-out with white corners and wrong on everything else — a photo, or
          a flat-colour placeholder, had a button sitting in the middle of it.
          `min-h-9` holds the row open on cards that have no badge, so images
          across a row still line up. */}
      <div className="flex min-h-9 items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {soldOut && (
            <span className="rounded-sm bg-stone-900 px-2 py-1 text-[10px] leading-none font-medium tracking-wide text-white uppercase dark:bg-stone-100 dark:text-stone-900">
              {dict.product.soldOut}
            </span>
          )}
          {onSale && !soldOut && (
            <span className="rounded-sm bg-red-600 px-2 py-1 text-[10px] leading-none font-medium tracking-wide text-white uppercase">
              {dict.product.savePercent(
                discountPercent(product.price, product.compareAtPrice as number),
              )}
            </span>
          )}
        </div>
        <WishlistButton productId={product.id} className="-mt-1 -me-1 shrink-0" />
      </div>

      <Link href={withLocale(lang, `/products/${product.slug}`)} className="flex flex-1 flex-col">
        <div className="aspect-4/5 px-2 pb-2">
          {/* The padding lives on the frame above and the image fills this
              inner box, which is sized to the frame's content area. Padding on
              the image's own containing block does not inset it — a `fill`
              image measured the full border box regardless — so the inset has
              to come from an element the image is laid out inside of. */}
          <div className="relative h-full w-full">
            {image ? (
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="(min-width: 1280px) 22vw, (min-width: 640px) 30vw, 50vw"
                priority={priority}
                // `contain`, not `cover`: a cut-out cropped to fill a 4:5 frame
                // loses its sleeves. This shows the whole garment, at the cost
                // of letterboxing a photo — which the white card absorbs.
                className={`object-contain transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                  soldOut ? 'opacity-50' : ''
                }`}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-stone-400 dark:text-smoke">
                {dict.common.noImage}
              </div>
            )}
          </div>
        </div>

        {/* Price under the title rather than opposite it. A discounted product
            shows two amounts, which is roughly twice the width a
            title-left/price-right row budgets for — it squeezed titles until
            they broke mid-word ("Slim Chino Trouser / s"). */}
        <div className="mt-auto px-1 pt-2 pb-1">
          <h3 className="text-sm font-medium wrap-break-word text-stone-900 dark:text-stone-100">
            {product.title}
          </h3>
          <div className="mt-1">
            <ProductPrice
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              lang={lang}
            />
          </div>
          {colorCount > 0 && (
            <p className="mt-1 text-xs text-stone-400 dark:text-smoke">
              {dict.product.colorCount(colorCount)}
            </p>
          )}
        </div>
      </Link>
    </div>
  )
}
