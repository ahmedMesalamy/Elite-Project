import { type Locale, getDictionary } from '@/i18n'
import { formatPrice } from '@/lib/format'
import { isDiscounted } from '@/lib/pricing'

/**
 * A product's price, marked as a sale when there is one to mark.
 *
 * `compareAtPrice` is what the product used to cost. It is display-only — the
 * checkout re-reads `price` from the database and charges that, so nothing here
 * can affect what a shopper is billed.
 *
 * The comparison is re-checked at render rather than trusted from the field's
 * own validation: rows saved before that validation existed, or edited straight
 * in the database, could still hold a "was" price at or below the current one,
 * and a strike-through claiming a shopper saved nothing is worse than no
 * strike-through at all.
 */
export function ProductPrice({
  price,
  compareAtPrice,
  lang,
  size = 'sm',
}: {
  price: number
  compareAtPrice?: number | null
  lang: Locale
  /** `sm` on a grid card, `lg` on the product page. */
  size?: 'sm' | 'lg'
}) {
  const dict = getDictionary(lang)
  // Shared with the card's percentage badge, so the two cannot disagree.
  const onSale = isDiscounted(price, compareAtPrice)

  const nowClass = size === 'lg' ? 'text-lg' : 'text-sm'
  const wasClass = size === 'lg' ? 'text-sm' : 'text-xs'

  if (!onSale) {
    return (
      <p className={`${nowClass} text-stone-600 dark:text-smoke`}>{formatPrice(price, lang)}</p>
    )
  }

  return (
    // `flex-wrap` because the pair is twice as wide as a single price, and on a
    // two-column phone grid the card cannot always hold both on one line.
    <p className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={`${nowClass} font-medium text-red-600 dark:text-red-400`}>
        <span className="sr-only">{dict.product.priceNow} </span>
        {formatPrice(price, lang)}
      </span>
      {/* <s> is the element for "no longer accurate", which is exactly what an
          old price is — and it survives a stylesheet failing to load. */}
      <s className={`${wasClass} text-stone-400 dark:text-stone-500`}>
        <span className="sr-only">{dict.product.priceWas} </span>
        {formatPrice(compareAtPrice, lang)}
      </s>
    </p>
  )
}
