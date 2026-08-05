/**
 * The one place that decides whether a product is on sale, and by how much.
 *
 * Both the card badge and the price line ask these questions, and they must
 * agree: a card reading "Save 25%" above a price pair implying 24% is the kind
 * of thing a customer screenshots. Keeping the arithmetic here rather than
 * inline in each component is what guarantees they cannot drift.
 */

/**
 * Whether a compare-at price marks a real discount.
 *
 * Re-asked at render rather than trusted from the field's own validation:
 * rows saved before that validation existed, or edited straight in the
 * database, can still hold a "was" price at or below the current one. A
 * strike-through claiming the shopper saved nothing is worse than none.
 */
export function isDiscounted(
  price: number,
  compareAtPrice?: number | null,
): compareAtPrice is number {
  return (
    typeof compareAtPrice === 'number' &&
    Number.isFinite(compareAtPrice) &&
    compareAtPrice > price &&
    price >= 0
  )
}

/**
 * The saving as a whole percent, off the original price.
 *
 * Measured against `compareAtPrice`, not `price` — "25% off 3,399" is the
 * discount; dividing by the new price instead would answer a different
 * question ("the old price is 33% more than the new one") and overstate every
 * sale on the site.
 *
 *   3,399 -> 2,559  =>  840 / 3,399  =>  25%
 */
export function discountPercent(price: number, compareAtPrice: number): number {
  return Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
}
