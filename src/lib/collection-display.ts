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
 * The five treatments.
 *
 * The first three sell the *idea* of the collection with a photograph, and are
 * three genuinely different shapes rather than one shape at three widths —
 * which is what `card` and `banner` were when this started, and the reason a
 * home page using both looked like it was repeating itself:
 *
 *   - `card` is the compact tile, and the default: a 16:10 photograph with the
 *     name over the foot of it, sharing a row with its neighbours.
 *   - `banner` splits. The photograph takes one half and the words take the
 *     other, on the page's own surface with a real button under them. Nothing
 *     sits on top of the image at all, which is what makes it read as a
 *     different object rather than as a wider card.
 *   - `spotlight` is the cinematic one: a wide photograph with the name centred
 *     on it, set large. One per home page is the point of it.
 *
 * The last two stop selling the idea and show the goods — the products drawn
 * with the shop's own card, so the row reads as the same shop. The difference
 * between those two is only whether the row wraps or scrolls:
 *
 *   - `grid` wraps, shows everything at once, and pushes the catalogue down the
 *     page by however many rows that takes.
 *   - `carousel` keeps them on one row of fixed height, so twelve products cost
 *     the same vertical space as three. That is the whole reason to want it,
 *     and the reason it can afford to move on its own.
 */
export const COLLECTION_STYLES = ['card', 'banner', 'spotlight', 'grid', 'carousel'] as const

export type CollectionStyle = (typeof COLLECTION_STYLES)[number]

export const toCollectionStyle = oneOf(COLLECTION_STYLES)

/** The styles that render products rather than a photograph. */
const PRODUCT_STYLES = new Set<CollectionStyle>(['grid', 'carousel'])

/** The photo styles that take the full width of the page whatever else is on it. */
const FULL_WIDTH_STYLES = new Set<CollectionStyle>(['banner', 'spotlight'])

export const isFullWidth = (style: CollectionStyle): boolean => FULL_WIDTH_STYLES.has(style)

/**
 * Whether this style needs its products populated.
 *
 * Worth its own function because it decides a query, not a class name: a page
 * of `card` collections joins no products at all, and that is the difference
 * between one cheap read and a join per tile for data nothing draws.
 */
export const showsProducts = (style: CollectionStyle): boolean => PRODUCT_STYLES.has(style)

/**
 * How a carousel moves when it is moving by itself.
 *
 * Two genuinely different things, not two speeds of one thing.
 *
 * `step` jumps a screenful at a time and then rests. It is the arrangement that
 * suits reading: nothing is in motion at the moment you are looking at it, and
 * the products line up in the same places every time so the eye knows where to
 * go. It is also the only one of the two that the prev/next buttons agree with,
 * since a stepping carousel has pages to step between.
 *
 * `glide` never stops — the whole row travels continuously and wraps around, so
 * the products are always in motion and there is no beginning or end to reach.
 * It reads as a shop front rather than as a slideshow, which is the effect a
 * "best sellers" strip usually wants, at the cost of being harder to read
 * anything in while it moves. It pauses on hover and focus for exactly that
 * reason.
 */
export const CAROUSEL_MOTIONS = ['step', 'glide'] as const

export type CarouselMotion = (typeof CAROUSEL_MOTIONS)[number]

export const toCarouselMotion = oneOf(CAROUSEL_MOTIONS)

/**
 * How big the product cards in a carousel are.
 *
 * `standard` is the density the shop started with — several cards to a row,
 * matching the catalogue below so the strip reads as part of the same shop.
 * `large` trades some of that count for size: fewer cards, each one bigger, so
 * a short curated row of hero pieces gets the presence a dense grid would deny
 * it. It only changes how wide each card is drawn; everything else — the
 * motion, the pausing, the products — is untouched.
 *
 * Only the carousel has this. The grid takes its density from the shop-wide
 * Layout setting, because a grid *is* the catalogue's density and a second
 * control fighting the first is how a page stops agreeing with itself. A
 * carousel is a strip of its own and can afford its own scale.
 */
export const CAROUSEL_SIZES = ['standard', 'large'] as const

export type CarouselSize = (typeof CAROUSEL_SIZES)[number]

export const toCarouselSize = oneOf(CAROUSEL_SIZES)

/**
 * The pace, in seconds per product.
 *
 * Means something slightly different in each motion, which is why it is one
 * field rather than two: stepping, it is how long the row rests before moving
 * on; gliding, it is how long a product takes to cross the row. In both it is
 * "how long you get to look at one thing", which is the question an editor is
 * actually answering.
 *
 * Floored at three because anything quicker cannot be read, and capped at
 * fifteen because past that a stepping carousel is a still image that changes
 * when nobody is looking, and a gliding one has stopped visibly moving.
 */
export const AUTOPLAY_SECONDS = { min: 3, max: 15, default: 5 } as const

export const toAutoplaySeconds = (value: unknown): number => {
  const seconds = typeof value === 'number' && Number.isFinite(value) ? value : NaN
  if (Number.isNaN(seconds)) return AUTOPLAY_SECONDS.default
  return Math.min(AUTOPLAY_SECONDS.max, Math.max(AUTOPLAY_SECONDS.min, Math.round(seconds)))
}

/** How many products an inline style draws before "view all" takes over. */
export const HOME_PRODUCT_LIMIT = { min: 2, max: 24, default: 8 } as const
