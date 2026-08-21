/**
 * How the storefront is arranged, as a handful of choices an editor makes once.
 *
 * The shop had exactly one layout: logo left, four columns of products, a
 * near-black footer. All of it good, none of it right for every shop — a
 * boutique with twelve products wants room around them, a catalogue with three
 * hundred wants them dense, and a shop that photographs on-model wants its
 * images cropped rather than letterboxed.
 *
 * Every option here is a real alternative rather than a slider: each one is a
 * decision the design already made silently, lifted into Site Settings and left
 * on the value the site has been shipping. Turning nothing on changes nothing.
 *
 * The unions and their narrowing live here; the class names each one resolves
 * to live with the component that renders them, so a layout choice cannot be
 * changed from a file that has never seen the markup it affects.
 */

/** Narrows a value read from the database to one of a fixed set of options. */
const oneOf =
  <T extends string>(options: readonly T[]) =>
  (value: unknown, fallback: T): T =>
    typeof value === 'string' && (options as readonly string[]).includes(value)
      ? (value as T)
      : fallback

/* -------------------------------------------------------------------------- */
/* Chrome                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * Where the header puts its three pieces: the wordmark, the search field and
 * the row of destinations.
 *
 * `inline` is what the shop has always used and what a catalogue wants — search
 * takes the slack in the middle, where a shopper looking for something expects
 * it. `centered` is the boutique arrangement: the wordmark alone on the top
 * line, which reads as a masthead rather than as navigation. `stacked` keeps
 * the wordmark left but gives search a full row of its own, which is what a
 * shop with a long name or a wide logo needs before the middle slot runs out.
 */
export const HEADER_LAYOUTS = ['inline', 'centered', 'stacked'] as const

export type HeaderLayout = (typeof HEADER_LAYOUTS)[number]

export const toHeaderLayout = oneOf(HEADER_LAYOUTS)

/**
 * How wide the page runs before it stops.
 *
 * Applied through a CSS variable rather than a class, because the header, the
 * footer, the offer banners, the announcement strip and the page body all have
 * to agree — the moment one of them is a different width the whole site looks
 * misaligned. See `--content-max` in styles.css.
 */
export const CONTENT_WIDTHS = ['standard', 'wide', 'narrow'] as const

export type ContentWidth = (typeof CONTENT_WIDTHS)[number]

export const toContentWidth = oneOf(CONTENT_WIDTHS)

/**
 * The radius on every card, button and field.
 *
 * Also a variable, and for a stronger reason than width: a shop with rounded
 * buttons and square cards does not read as a style, it reads as a mistake.
 * Driving both from one token means they cannot disagree.
 */
export const CORNER_STYLES = ['soft', 'sharp', 'round'] as const

export type CornerStyle = (typeof CORNER_STYLES)[number]

export const toCornerStyle = oneOf(CORNER_STYLES)

/**
 * How the footer closes the page.
 *
 * `dark` bookends the site against the announcement strip at the top. `light`
 * keeps the page's own surface and separates with a rule instead, for a shop
 * that does not want a black band. `minimal` drops to a single centred line —
 * everything the footer is obliged to carry and nothing else.
 */
export const FOOTER_STYLES = ['dark', 'light', 'minimal'] as const

export type FooterStyle = (typeof FOOTER_STYLES)[number]

export const toFooterStyle = oneOf(FOOTER_STYLES)

/* -------------------------------------------------------------------------- */
/* The catalogue                                                              */
/* -------------------------------------------------------------------------- */

/**
 * How many products sit across the grid.
 *
 * Named for the feeling rather than the column count, because the count changes
 * three times between a phone and a desktop and no single number describes it.
 */
export const PRODUCT_GRIDS = ['comfortable', 'compact', 'spacious'] as const

export type ProductGrid = (typeof PRODUCT_GRIDS)[number]

export const toProductGrid = oneOf(PRODUCT_GRIDS)

/**
 * What a product card is made of.
 *
 * `surface` lifts each product onto a white card, which is what a cut-out on a
 * transparent background needs — it gives the garment something to sit on.
 * `plain` removes the card entirely and lets the image meet the page, which is
 * the editorial treatment and wants photography rather than cut-outs.
 * `outline` keeps the edge and drops the fill, somewhere between the two.
 */
export const PRODUCT_CARDS = ['surface', 'plain', 'outline'] as const

export type ProductCardStyle = (typeof PRODUCT_CARDS)[number]

export const toProductCardStyle = oneOf(PRODUCT_CARDS)

/**
 * Whether a product image is fitted inside its frame or cropped to fill it.
 *
 * The one option here that can actively ruin a shop's photography if set the
 * wrong way, which is why it is a question rather than a constant: `contain`
 * shows a cut-out whole and letterboxes a photograph, `cover` fills the frame
 * and takes the sleeves off a cut-out. Which is right depends entirely on how
 * the shop shoots, and nothing in the code can work that out.
 */
export const IMAGE_FITS = ['contain', 'cover'] as const

export type ImageFit = (typeof IMAGE_FITS)[number]

export const toImageFit = oneOf(IMAGE_FITS)

/* -------------------------------------------------------------------------- */

/** Every layout decision, resolved. */
export type LayoutSettings = {
  header: HeaderLayout
  contentWidth: ContentWidth
  corners: CornerStyle
  footer: FooterStyle
  productGrid: ProductGrid
  productCard: ProductCardStyle
  imageFit: ImageFit
}

/**
 * What the storefront looked like before any of this was configurable.
 *
 * Shared by the admin fields and by the storefront's fallback, so a shop that
 * never opens the Layout tab renders byte-for-byte what it rendered before.
 */
export const LAYOUT_DEFAULTS: LayoutSettings = {
  header: 'inline',
  contentWidth: 'standard',
  corners: 'soft',
  footer: 'dark',
  productGrid: 'comfortable',
  productCard: 'surface',
  imageFit: 'contain',
}
