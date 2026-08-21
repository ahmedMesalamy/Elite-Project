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
/* Type and colour                                                            */
/* -------------------------------------------------------------------------- */

/**
 * The face the shop sets its headings in.
 *
 * Body copy is always Inter — it is doing a job (prices, labels, descriptions)
 * that wants no personality at all. The display face is where a shop sounds
 * like itself, so that is the one worth choosing.
 *
 * Every option has an Arabic counterpart, chosen so the two scripts keep the
 * same voice rather than the Arabic page quietly falling back to whatever the
 * system has: the two serif options pair with Amiri, the two sans options with
 * Noto Sans Arabic. See the `--font-display` tokens in styles.css.
 */
export const HEADING_FONTS = ['fraunces', 'playfair', 'grotesk', 'inter'] as const

export type HeadingFont = (typeof HEADING_FONTS)[number]

export const toHeadingFont = oneOf(HEADING_FONTS)

/**
 * The one colour that carries every primary action.
 *
 * `ink` is what the shop shipped with, and it is not a colour so much as the
 * absence of one: near-black on a light page, near-white on a dark one, always
 * inverting. Every other option is a real hue that stays itself in both themes,
 * lightening a step in the dark so it does not go muddy against the page.
 *
 * Deliberately one accent rather than a palette. A shop that can set the button
 * colour, the link colour and the badge colour separately is a shop that will
 * end up with three, and they will not agree.
 */
export const BRAND_ACCENTS = ['ink', 'emerald', 'indigo', 'violet', 'rose', 'amber'] as const

export type BrandAccent = (typeof BRAND_ACCENTS)[number]

export const toBrandAccent = oneOf(BRAND_ACCENTS)

/**
 * How a primary button is filled.
 *
 * Applied through a `.btn-primary` class reading the accent, rather than props
 * threaded to the dozen buttons that exist — the checkout button and the
 * sign-in button should not be able to disagree about what a button is.
 */
export const BUTTON_STYLES = ['solid', 'outline', 'soft'] as const

export type ButtonStyle = (typeof BUTTON_STYLES)[number]

export const toButtonStyle = oneOf(BUTTON_STYLES)

/**
 * What colour the "Save 40%" badge is.
 *
 * Red was hard-coded, which is the right instinct — a discount badge reads as
 * urgent and red is how that is spelled — and the wrong default for a shop
 * whose palette is anything but neutral. `accent` follows the brand colour;
 * `ink` drops the colour entirely, for a shop that would rather not shout.
 */
export const SALE_BADGES = ['red', 'accent', 'ink'] as const

export type SaleBadge = (typeof SALE_BADGES)[number]

export const toSaleBadge = oneOf(SALE_BADGES)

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

/**
 * The shape of a product's frame in the grid.
 *
 * Which one flatters a garment depends on how it is shot, exactly as the fit
 * question does — a flat-lay wants a square, a full-length shot on a model
 * wants the tall one, and a cut-out sits happily in the 4:5 the shop started
 * with.
 */
export const IMAGE_SHAPES = ['portrait', 'square', 'classic', 'tall'] as const

export type ImageShape = (typeof IMAGE_SHAPES)[number]

export const toImageShape = oneOf(IMAGE_SHAPES)

/**
 * What a product card does when a pointer is over it.
 *
 * `none` is a real answer rather than a cop-out: on a phone hover never fires
 * at all, so a shop whose traffic is mostly touch is paying for an effect
 * nobody sees, and a scale transition on a long grid is not free.
 */
export const CARD_HOVERS = ['zoom', 'lift', 'fade', 'none'] as const

export type CardHover = (typeof CARD_HOVERS)[number]

export const toCardHover = oneOf(CARD_HOVERS)

/**
 * How much of the fold the hero takes.
 *
 * Only meaningful when Site Settings has a hero image — without one the hero is
 * three lines of copy and its height is whatever the copy needs.
 */
export const HERO_SIZES = ['compact', 'standard', 'tall'] as const

export type HeroSize = (typeof HERO_SIZES)[number]

export const toHeroSize = oneOf(HERO_SIZES)

/* -------------------------------------------------------------------------- */

/** Every layout decision, resolved. */
export type LayoutSettings = {
  header: HeaderLayout
  contentWidth: ContentWidth
  corners: CornerStyle
  footer: FooterStyle
  headingFont: HeadingFont
  accent: BrandAccent
  buttons: ButtonStyle
  saleBadge: SaleBadge
  productGrid: ProductGrid
  productCard: ProductCardStyle
  imageFit: ImageFit
  imageShape: ImageShape
  cardHover: CardHover
  heroSize: HeroSize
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
  headingFont: 'fraunces',
  accent: 'ink',
  buttons: 'solid',
  saleBadge: 'red',
  productGrid: 'comfortable',
  productCard: 'surface',
  imageFit: 'contain',
  imageShape: 'portrait',
  cardHover: 'zoom',
  heroSize: 'standard',
}
