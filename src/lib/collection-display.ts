/**
 * How a collection presents itself on the home page.
 *
 * A collection is a piece of merchandising, and merchandising is not one shape.
 * "Summer sale" wants a photograph the size of the page; "Best sellers" wants
 * the products themselves, moving, so a shopper sees six of them without
 * scrolling. Both were previously the same tile linking away to another page,
 * which is the arrangement that suits neither.
 *
 * So the style is per collection rather than per site — unlike everything in
 * `layout.ts`, which is one decision the whole shop lives with. Two collections
 * on the same home page can legitimately want different treatments, and forcing
 * them to agree is what makes a home page look like a template.
 *
 * The unions and their narrowing live here; the class names each resolves to
 * live with the component that draws them, exactly as the layout options do.
 */

/** Narrows a value read from the database to one of a fixed set of options. */
const oneOf =
  <T extends string>(options: readonly T[]) =>
  (value: unknown, fallback: T): T =>
    typeof value === 'string' && (options as readonly string[]).includes(value)
      ? (value as T)
      : fallback

/**
 * The four treatments.
 *
 * `card` is what every collection did before this existed and stays the
 * default: a photo tile that shares a row with the other tiles and opens the
 * collection's own page. It sells the *idea* of the collection, which is what
 * you want when the photograph is better than any one product in it.
 *
 * `banner` is the same card given the whole width, always, however many others
 * are on the page. For the one collection a shop is actually running this week.
 *
 * `grid` and `carousel` both stop selling the idea and show the goods — the
 * products drawn with the shop's own card, so the row reads as the same shop.
 * The difference between them is only whether the row wraps or scrolls:
 *
 *   - `grid` wraps, shows everything at once, and pushes the catalogue down the
 *     page by however many rows that takes.
 *   - `carousel` scrolls sideways in one row of fixed height, so twelve
 *     products cost the same vertical space as three. That is the whole reason
 *     to want it, and the reason it can afford to advance on its own.
 */
export const COLLECTION_STYLES = ['card', 'banner', 'grid', 'carousel'] as const

export type CollectionStyle = (typeof COLLECTION_STYLES)[number]

export const toCollectionStyle = oneOf(COLLECTION_STYLES)

/** The styles that render products rather than a photograph. */
const PRODUCT_STYLES = new Set<CollectionStyle>(['grid', 'carousel'])

/**
 * Whether this style needs its products populated.
 *
 * Worth its own function because it decides a query, not a class name: a page
 * of `card` collections joins no products at all, and that is the difference
 * between one cheap read and a join per tile for data nothing draws.
 */
export const showsProducts = (style: CollectionStyle): boolean => PRODUCT_STYLES.has(style)

/**
 * How long a carousel rests on each page before advancing, in seconds.
 *
 * Floored at three because anything quicker cannot be read, and capped at
 * fifteen because past that it is not advancing, it is a still image that
 * changes when nobody is looking.
 */
export const AUTOPLAY_SECONDS = { min: 3, max: 15, default: 5 } as const

export const toAutoplaySeconds = (value: unknown): number => {
  const seconds = typeof value === 'number' && Number.isFinite(value) ? value : NaN
  if (Number.isNaN(seconds)) return AUTOPLAY_SECONDS.default
  return Math.min(AUTOPLAY_SECONDS.max, Math.max(AUTOPLAY_SECONDS.min, Math.round(seconds)))
}

/** How many products an inline style draws before "view all" takes over. */
export const HOME_PRODUCT_LIMIT = { min: 2, max: 24, default: 8 } as const
