/**
 * The two offers the shop can run, and the arithmetic they imply for a bag.
 *
 * Both are configured in Site Settings → Offers, and both are read by three
 * places that must agree to the cent: the banner at the top of the site, the
 * summary on the bag page, and the Stripe session the checkout route creates.
 * Keeping the rules here — as pure functions over plain numbers, with no
 * Payload or React in sight — is what lets the server re-derive a total from
 * database prices and land on the same figure the shopper was quoted.
 *
 * Nothing in this file trusts the browser. The bag page calls it for display;
 * `/checkout-session` calls it again over prices it just read from Postgres,
 * and that second answer is the one that is charged.
 */

/**
 * Rounds to whole cents.
 *
 * Prices are stored as decimal dollars, so adding a dozen of them accumulates
 * binary-fraction error — 29.99 × 3 is 89.97000000000001 — and that lands in a
 * `unit_amount` for Stripe, in a total written to the order, and in the number
 * printed on the page. Rounding at every boundary keeps all three identical.
 */
const money = (value: number): number => Math.round(value * 100) / 100

/**
 * Narrows a value read from the database to one of a fixed set of options.
 *
 * The caller supplies the fallback rather than it being baked in here, because
 * the two offers ship with different looks — the point of the pairing is that
 * they do not arrive identical — and a row saved before these columns existed
 * should land on the same look a fresh install would have shown.
 */
const oneOf =
  <T extends string>(options: readonly T[]) =>
  (value: unknown, fallback: T): T =>
    typeof value === 'string' && (options as readonly string[]).includes(value)
      ? (value as T)
      : fallback

/* -------------------------------------------------------------------------- */
/* Banner appearance                                                          */
/* -------------------------------------------------------------------------- */

/**
 * The looks a banner can be given, in the order the admin panel lists them.
 *
 * Several rather than one because the two offers run side by side: a shop
 * announcing "buy 4, get 1 free" and "free delivery over $75" in the same
 * treatment reads as one long sentence nobody finishes. Giving each its own
 * shape is what keeps the second banner from being wallpaper.
 *
 * The first five are bands and shapes rendered in the page flow. `popup` is the
 * odd one and is handled separately: it leaves the flow entirely and floats in
 * over the corner, with a delay and a dismissal to remember, so it is routed to
 * a client component while the rest stay server-rendered markup.
 */
export const BANNER_STYLES = ['strip', 'gradient', 'card', 'ribbon', 'ticker', 'popup'] as const

export type BannerStyle = (typeof BANNER_STYLES)[number]

/**
 * The subset the announcement bar can use.
 *
 * Everything except `popup`. The announcement is the shop's standing message —
 * the one line that is true on every page, every day — and a standing message
 * that can be dismissed forever is not a standing message. The offers are the
 * things that come and go, and they are the ones that earn a popup.
 */
export const ANNOUNCEMENT_STYLES = ['strip', 'gradient', 'card', 'ribbon', 'ticker'] as const

export type AnnouncementStyle = (typeof ANNOUNCEMENT_STYLES)[number]

/**
 * The near-black strip the shop has always used.
 *
 * One constant for the admin field's `defaultValue`, the storefront's fallback
 * and the restore button, so the three cannot disagree about what "default"
 * means — which is the only way a restore button is trustworthy.
 */
export const ANNOUNCEMENT_DEFAULTS = { style: 'strip', accent: 'ink' } as const satisfies {
  accent: BannerAccent
  style: AnnouncementStyle
}

export const toBannerStyle = oneOf(BANNER_STYLES)

/**
 * The colour each style is built from.
 *
 * Named for the feeling rather than the hex — every style derives its
 * background, border and text from the one choice, so an editor picks once and
 * the whole banner stays coherent instead of assembling a colour scheme.
 */
export const BANNER_ACCENTS = ['amber', 'emerald', 'rose', 'violet', 'ink'] as const

export type BannerAccent = (typeof BANNER_ACCENTS)[number]

export const toBannerAccent = oneOf(BANNER_ACCENTS)

/**
 * Where a banner is shown.
 *
 * `everywhere` sits under the announcement bar on every page, which is what an
 * offer worth advertising wants. `bag` shows it only on the bag page, for an
 * offer that is really a nudge at the checkout rather than a headline — and for
 * a shop that would rather not stack three strips above its header.
 */
export const BANNER_PLACEMENTS = ['everywhere', 'bag'] as const

export type BannerPlacement = (typeof BANNER_PLACEMENTS)[number]

export const toBannerPlacement = oneOf(BANNER_PLACEMENTS)

export type BannerLook = {
  style: BannerStyle
  accent: BannerAccent
  placement: BannerPlacement
}

/* -------------------------------------------------------------------------- */
/* The offers                                                                 */
/* -------------------------------------------------------------------------- */

/**
 * "Buy N, get M free."
 *
 * The reward is counted in *units*, not lines: three of one shirt is three
 * items towards the offer, the same as three different shirts. And the free
 * ones are the cheapest in each group, which is both the industry convention
 * and the only version a shopper can verify — "the cheapest of every five is
 * on us" is checkable against the bag; "one of every five" is not.
 */
export type FreeItemOffer = {
  /** How many the shopper pays for. */
  buyQuantity: number
  /** How many they then get free. */
  freeQuantity: number
  /** `buyQuantity + freeQuantity` — the units that earn one reward. */
  groupSize: number
  /** Banner wording, already localized with its tokens filled in. */
  message: string
  look: BannerLook
}

/** Delivery costs nothing once the goods total reaches `threshold`. */
export type FreeDeliveryOffer = {
  threshold: number
  message: string
  look: BannerLook
}

/**
 * What each figure starts at, before an editor touches Site Settings.
 *
 * Shared by the admin fields (as their `defaultValue`) and by the storefront
 * (as its fallback for a field never saved, or blanked). One constant for both
 * is what stops the panel showing 75 while the cart charges against 0.
 */
export const OFFER_DEFAULTS = {
  /** Buy four… */
  freeItemBuyQuantity: 4,
  /** …get the fifth free. */
  freeItemFreeQuantity: 1,
  /** The value the storefront advertised as free delivery before it was editable. */
  freeDeliveryThreshold: 75,
  /** And the flat rate it implied below that. */
  deliveryRate: 8,
} as const

/**
 * The look each offer's banner starts with.
 *
 * Different on purpose: run both at their defaults and you get a bold band and
 * a quiet strip rather than two of the same thing arguing above the header.
 * Mirrored by the `defaultValue`s on the admin fields, so what an editor sees
 * in the panel is what a never-saved shop is already rendering.
 */
/**
 * How long the corner toast waits before sliding in, in milliseconds.
 *
 * Not immediate: a toast that is already there when the page paints reads as
 * part of the furniture and gets dismissed with the same reflex as a cookie
 * banner. Arriving a beat after the shopper has started reading is what makes
 * it register as something the shop is telling them.
 *
 * Not configurable, and deliberately so — it is a detail of how the popup
 * behaves rather than a decision about the offer, and every extra field in
 * Site Settings is one more thing to understand before running a promotion.
 */
export const POPUP_DELAY_MS = 2500

/**
 * Added between two popups, so a shop running both does not fire them at once.
 */
export const POPUP_STAGGER_MS = 700

export const BANNER_DEFAULTS = {
  freeItem: { style: 'gradient', accent: 'violet' },
  freeDelivery: { style: 'strip', accent: 'emerald' },
} as const satisfies Record<
  'freeItem' | 'freeDelivery',
  { style: BannerStyle; accent: BannerAccent }
>

/** Everything the storefront needs to price a bag and advertise why. */
export type Promotions = {
  /** Null when the offer is switched off in Site Settings. */
  freeItem: FreeItemOffer | null
  /** Null when the offer is switched off in Site Settings. */
  freeDelivery: FreeDeliveryOffer | null
  /**
   * What delivery costs an order that does not qualify for free delivery — and
   * every order, when the free-delivery offer is off. A shop that never charges
   * for delivery sets this to zero rather than switching the offer on with a
   * threshold of nothing, which would advertise a promise it isn't making.
   */
  deliveryRate: number
}

/* -------------------------------------------------------------------------- */
/* The arithmetic                                                             */
/* -------------------------------------------------------------------------- */

/** One bag line, reduced to the only two things pricing cares about. */
export type PricedLine = { price: number; quantity: number }

/** What the free-item offer is worth against a particular bag. */
export type FreeItemOutcome = {
  /** How many units are currently free. */
  freeUnits: number
  /** What those units would have cost. */
  discount: number
  /** Units still to add before the next one becomes free. Never zero. */
  unitsToNext: number
}

/**
 * Which units the offer gives away, and what they were worth.
 *
 * Every unit in the bag is laid out most-expensive first and cut into groups of
 * `groupSize`; the last `freeQuantity` of each *complete* group are free. Sorted
 * that way, "the last of the group" and "the cheapest of the group" are the same
 * units, so the shopper always loses the least valuable items rather than
 * whichever ones happened to be added last.
 *
 *   buy 4 get 1, bag of [100, 80, 60, 40, 20, 15]
 *   -> group one is [100, 80, 60, 40, 20], its cheapest (20) is free
 *   -> the leftover 15 is not a group, so it earns nothing yet
 *
 * A partial group is deliberately worth nothing: paying for four is the price
 * of the fifth, and discounting an incomplete group would be a different offer
 * from the one on the banner.
 */
export function freeItemOutcome(
  lines: readonly PricedLine[],
  offer: FreeItemOffer,
): FreeItemOutcome {
  const { groupSize, freeQuantity } = offer

  // One entry per unit. A line of three counts three times, because the offer
  // is "buy four items", not "buy four different items".
  const units: number[] = []
  for (const line of lines) {
    const quantity = Math.max(0, Math.floor(line.quantity))
    for (let index = 0; index < quantity; index += 1) units.push(line.price)
  }
  units.sort((a, b) => b - a)

  let freeUnits = 0
  let discount = 0
  // `end` walks the last index of each complete group: 4, 9, 14, … for groups
  // of five. Anything past the final one is an incomplete group and is skipped.
  for (let end = groupSize - 1; end < units.length; end += groupSize) {
    for (let taken = 0; taken < freeQuantity; taken += 1) {
      discount += units[end - taken]
      freeUnits += 1
    }
  }

  return {
    freeUnits,
    discount: money(discount),
    // Counting from the remainder rather than from zero: an empty bag and a bag
    // holding one full group both need a whole group more, which is the honest
    // answer to "how many until the next free one".
    unitsToNext: groupSize - (units.length % groupSize),
  }
}

/** Everything the bag summary, the order record and Stripe need to agree on. */
export type CartTotals = {
  /** The goods at list price, before any offer. */
  subtotal: number
  /** What the free-item offer took off. Zero when it is off or unearned. */
  discount: number
  /** `subtotal - discount` — what the goods actually cost. */
  goodsTotal: number
  shipping: number
  /** `goodsTotal + shipping` — what the shopper pays. */
  total: number
  /** Null when the free-item offer is switched off. */
  freeItem: FreeItemOutcome | null
  /** Null when the free-delivery offer is switched off. */
  freeDelivery: {
    qualified: boolean
    /** How much more to spend to qualify, or 0 once they have. */
    remaining: number
  } | null
}

/**
 * Prices a bag under the shop's current offers.
 *
 * The order of operations is the part worth pinning down: the free items come
 * off first, and the free-delivery threshold is then measured against what is
 * *left*. Measuring it against the pre-discount subtotal would hand out free
 * delivery on an order that never reached the threshold in money — the shop
 * would be paying for the same items twice, once as the free item and again as
 * the postage. Both offers stay honest this way, at the cost of the shopper
 * occasionally needing one more item than they expected; the bag page says how
 * many, so nobody is left guessing.
 *
 * `deliveryFee` is the charge for the governorate the shopper picked, and it
 * replaces the flat rate for this bag. It arrives as an argument rather than
 * being read from `promotions` because it is per-order rather than per-shop:
 * the bag page prices without one (nobody has chosen yet), the checkout page
 * re-prices with one the moment the dropdown changes, and `/place-order` runs
 * the same call a third time over a fee it re-read from the database. Passing
 * `null` or leaving it off means "no governorate chosen", which falls back to
 * the flat rate — the only figure the shop can honestly quote before it knows
 * where the parcel is going.
 */
export function cartTotals(
  lines: readonly PricedLine[],
  promotions: Promotions,
  deliveryFee?: number | null,
): CartTotals {
  const subtotal = money(
    lines.reduce((sum, line) => sum + line.price * Math.max(0, Math.floor(line.quantity)), 0),
  )

  const freeItem = promotions.freeItem ? freeItemOutcome(lines, promotions.freeItem) : null
  const discount = freeItem?.discount ?? 0
  const goodsTotal = money(subtotal - discount)

  const offer = promotions.freeDelivery
  const qualified = offer ? goodsTotal >= offer.threshold : false
  // A governorate's own fee where there is one, the shop-wide flat rate where
  // there is not. Guarded against a negative or non-finite value reaching the
  // arithmetic: this number comes off a database row an editor can type into,
  // and a bag that subtracts postage is not a bag anyone should be charged for.
  const rate =
    typeof deliveryFee === 'number' && Number.isFinite(deliveryFee)
      ? Math.max(0, deliveryFee)
      : promotions.deliveryRate
  // An empty bag is not an order, and charging postage on nothing would show a
  // total on a page that has no items to deliver.
  const shipping = lines.length === 0 || qualified ? 0 : money(rate)

  return {
    subtotal,
    discount,
    goodsTotal,
    shipping,
    total: money(goodsTotal + shipping),
    freeItem,
    freeDelivery: offer
      ? { qualified, remaining: money(Math.max(0, offer.threshold - goodsTotal)) }
      : null,
  }
}
