import Image from 'next/image'
import Link from 'next/link'

import { type Locale, getDictionary, withLocale } from '@/i18n'
import type { Product } from '@/payload-types'
import { ProductPrice } from '@/components/ProductPrice'
import { WishlistButton } from '@/components/wishlist/WishlistButton'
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
    // The whole card is one tinted tile — image and copy together — rather than
    // a tile behind the image only. Product shots are cut-outs on a transparent
    // background, so the tint is what gives them a surface to sit on, and
    // carrying it behind the name and price keeps the card reading as a single
    // object instead of a picture with a caption loose beneath it.
    //
    // The save button sits alongside the link rather than inside it: a <button>
    // nested in an <a> is invalid, and either the card navigates when you meant
    // to save or the heart swallows clicks meant for the card.
    <div className="group relative overflow-hidden rounded-sm bg-tile dark:bg-stone-900">
      <WishlistButton
        productId={product.id}
        // Logical inset so it lands top-right in English and top-left in Arabic.
        className="absolute inset-e-1 top-1 z-10"
      />
      <Link href={withLocale(lang, `/products/${product.slug}`)} className="block">
        {/* Badge anchored to the card, not to the padded frame below, so it
            keeps to the corner rather than floating in by the frame's inset. */}
        {soldOut && (
          <span className="absolute inset-s-2 top-2 z-10 rounded-sm bg-stone-900/85 px-2 py-1 text-xs tracking-wide text-white uppercase backdrop-blur dark:bg-stone-100/90 dark:text-stone-900">
            {dict.product.soldOut}
          </span>
        )}
        <div className="aspect-4/5 p-4 sm:p-6">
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
                // of letterboxing a photo — which the tint absorbs.
                className={`object-contain transition-transform duration-500 ease-out group-hover:scale-[1.04] ${
                  soldOut ? 'opacity-60' : ''
                }`}
              />
            ) : (
              <div className="flex h-full items-center justify-center text-sm text-stone-400 dark:text-antique">
                {dict.common.noImage}
              </div>
            )}
          </div>
        </div>
        {/* Price under the title rather than opposite it. A discounted product
            shows two amounts, which is roughly twice the width the old
            title-left/price-right row budgeted for — it squeezed titles until
            they broke mid-word ("Slim Chino Trouser / s"). Stacked, each gets
            the full card. */}
        <div className="px-3 pb-3 sm:px-4 sm:pb-4">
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
            <p className="mt-1 text-xs text-stone-400 dark:text-antique">
              {dict.product.colorCount(colorCount)}
            </p>
          )}
        </div>
      </Link>
    </div>
  )
}
