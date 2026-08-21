import type { ReactNode } from 'react'

import type { ProductGrid as ProductGridDensity } from '@/lib/layout'

/**
 * The grid every list of products sits in — the shop page, the wishlist, and
 * the "you may also like" row at the foot of a product.
 *
 * One component rather than the identical class string written out in three
 * places, which is what it was: the density is now an editor's choice, and
 * three copies of it is three chances for the wishlist to keep four columns
 * after the shop moved to five.
 *
 * The gutters grow with the columns rather than staying fixed. A spacious grid
 * with tight gutters is not spacious, it is a wide card with a lot of padding —
 * the space between products is most of what the choice is actually about.
 */
const DENSITIES: Record<ProductGridDensity, string> = {
  /** What the shop shipped with: two on a phone, four at a desk. */
  comfortable: 'grid-cols-2 gap-x-3 gap-y-8 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-12 xl:grid-cols-4',
  /** For a deep catalogue, where scrolling past everything is the real cost. */
  compact: 'grid-cols-2 gap-x-2 gap-y-6 sm:grid-cols-4 sm:gap-x-3 sm:gap-y-8 xl:grid-cols-5',
  /** For a short one, where each product can afford to be an image. */
  spacious: 'grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-14 xl:grid-cols-3',
}

export function ProductGrid({
  density,
  children,
}: {
  density: ProductGridDensity
  children: ReactNode
}) {
  return <div className={`mt-6 grid sm:mt-8 ${DENSITIES[density]}`}>{children}</div>
}
