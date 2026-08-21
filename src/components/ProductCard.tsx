import Image from 'next/image'
import Link from 'next/link'

import { type Locale, getDictionary, withLocale } from '@/i18n'
import type { Product } from '@/payload-types'
import { ProductPrice } from '@/components/ProductPrice'
import { WishlistButton } from '@/components/wishlist/WishlistButton'
import type {
  CardHover,
  ImageFit,
  ImageShape,
  LayoutSettings,
  ProductCardStyle,
  SaleBadge,
} from '@/lib/layout'
import { getFirstImage } from '@/lib/media'
import { discountPercent, isDiscounted } from '@/lib/pricing'

/**
 * What the card is made of, per Site Settings → Layout.
 *
 * `surface` is the shop's original and the safest: a white card lifted off the
 * tinted page, rather than a tinted card on a white one. Product shots are
 * cut-outs, so they need a surface — and this way the surface is the brightest
 * thing on the page, which is where the product should be.
 *
 * `plain` gives that up deliberately. With photography rather than cut-outs
 * there is nothing to lift, and the card edge is then just a box drawn around a
 * picture; removing it lets the images set the rhythm of the grid instead. The
 * hover lift goes with it — there is no card left to lift — so the image scale
 * carries the interaction alone.
 *
 * `outline` keeps the edge and drops the fill, for a shop that wants the grid
 * structured without a second surface colour in play.
 */
const CARD_STYLES: Record<ProductCardStyle, string> = {
  surface: 'rounded-card border border-stone-200/80 bg-surface p-2 sm:p-3 dark:border-line',
  plain: '',
  outline: 'rounded-card border border-stone-300 p-2 sm:p-3 dark:border-line',
}

/**
 * Whether the image is fitted or cropped.
 *
 * `contain` shows a cut-out whole at the cost of letterboxing a photograph —
 * which a `surface` card absorbs and a `plain` one does not. `cover` fills the
 * frame, which is what on-model photography wants and what takes the sleeves
 * off a cut-out. Neither is right in general; it depends on how the shop
 * shoots, which is exactly why it is a setting.
 */
const IMAGE_FITS: Record<ImageFit, string> = {
  contain: 'object-contain',
  cover: 'object-cover',
}

/**
 * The shape of the frame each product sits in.
 *
 * Which one flatters a garment depends on how it is shot, exactly as the fit
 * question does — a flat-lay wants the square, a full-length shot on a model
 * wants the tall one.
 */
const IMAGE_SHAPES: Record<ImageShape, string> = {
  portrait: 'aspect-4/5',
  square: 'aspect-square',
  classic: 'aspect-3/4',
  tall: 'aspect-2/3',
}

/**
 * What happens under a pointer, split between the card and the image because
 * the two effects live on different elements.
 *
 * `none` is a real answer: on a phone hover never fires, so a touch-first shop
 * is paying for an effect nobody sees — and a scale transition on every card of
 * a long grid is not free.
 */
const CARD_HOVERS: Record<CardHover, { card: string; image: string }> = {
  zoom: { card: 'transition-shadow hover:shadow-md', image: 'group-hover:scale-[1.04]' },
  lift: {
    card: 'transition-[transform,box-shadow] hover:-translate-y-1 hover:shadow-lg',
    image: '',
  },
  fade: { card: 'transition-shadow hover:shadow-md', image: 'group-hover:opacity-80' },
  none: { card: '', image: '' },
}

/**
 * The discount badge.
 *
 * Red was hard-coded, which is the right instinct — a discount reads as urgent
 * and red is how that is spelled — and the wrong default for a shop whose
 * palette is anything but neutral.
 */
const SALE_BADGES: Record<SaleBadge, string> = {
  red: 'bg-red-600 text-white',
  accent: 'bg-accent text-accent-ink',
  ink: 'bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900',
}

/**
 * The five layout choices a card is drawn from.
 *
 * Taken as one object rather than five props. `LayoutSettings` satisfies it, so
 * every call site passes the same `site.layout` it already has — and the next
 * choice added here does not mean editing three pages to thread it through.
 */
export type ProductCardLook = Pick<
  LayoutSettings,
  'productCard' | 'imageFit' | 'imageShape' | 'cardHover' | 'saleBadge'
>

export function ProductCard({
  product,
  lang,
  look,
  priority = false,
}: {
  product: Product
  lang: Locale
  look: ProductCardLook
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
  const hover = CARD_HOVERS[look.cardHover]

  return (
    // The save button sits alongside the link rather than inside it: a <button>
    // nested in an <a> is invalid, and either the card navigates when you meant
    // to save or the heart swallows clicks meant for the card.
    <div className={`group flex flex-col ${CARD_STYLES[look.productCard]} ${hover.card}`}>
      {/* A row of its own for the badges and the heart, so neither can ever
          land on the product. Floating the heart over the image was fine on a
          cut-out with white corners and wrong on everything else — a photo, or
          a flat-colour placeholder, had a button sitting in the middle of it.
          `min-h-9` holds the row open on cards that have no badge, so images
          across a row still line up. */}
      <div className="flex min-h-9 items-start justify-between gap-2">
        <div className="flex flex-wrap gap-1">
          {soldOut && (
            <span className="rounded-control bg-stone-900 px-2 py-1 text-[10px] leading-none font-medium tracking-wide text-white uppercase dark:bg-stone-100 dark:text-stone-900">
              {dict.product.soldOut}
            </span>
          )}
          {onSale && !soldOut && (
            <span
              className={`rounded-control px-2 py-1 text-[10px] leading-none font-medium tracking-wide uppercase ${SALE_BADGES[look.saleBadge]}`}
            >
              {dict.product.savePercent(
                discountPercent(product.price, product.compareAtPrice as number),
              )}
            </span>
          )}
        </div>
        <WishlistButton productId={product.id} className="-mt-1 -me-1 shrink-0" />
      </div>

      <Link href={withLocale(lang, `/products/${product.slug}`)} className="flex flex-1 flex-col">
        <div className={`${IMAGE_SHAPES[look.imageShape]} px-2 pb-2`}>
          {/* The padding lives on the frame above and the image fills this
              inner box, which is sized to the frame's content area. Padding on
              the image's own containing block does not inset it — a `fill`
              image measured the full border box regardless — so the inset has
              to come from an element the image is laid out inside of. */}
          <div
            className={`relative h-full w-full ${
              // A cropped image is scaled on hover with no letterboxing to grow
              // into, so without clipping it spills over the card's own edge.
              // `contain` has margin inside the frame and needs no clip.
              look.imageFit === 'cover' ? 'overflow-hidden rounded-control' : ''
            }`}
          >
            {image ? (
              <Image
                src={image.url}
                alt={image.alt}
                fill
                sizes="(min-width: 1280px) 22vw, (min-width: 640px) 30vw, 50vw"
                priority={priority}
                className={`${IMAGE_FITS[look.imageFit]} transition-[transform,opacity] duration-500 ease-out ${
                  hover.image
                } ${soldOut ? 'opacity-50' : ''}`}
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
