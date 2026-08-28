import { unstable_cache } from 'next/cache'
import { cache } from 'react'

import { type Locale, getDictionary } from '@/i18n'

import { CACHE_TAGS, CACHE_TTL } from './cache'
import { formatPrice } from './format'
import {
  LAYOUT_DEFAULTS,
  type LayoutSettings,
  toBrandAccent,
  toButtonStyle,
  toCardHover,
  toContentWidth,
  toCornerStyle,
  toFooterStyle,
  toHeaderLayout,
  toHeadingFont,
  toHeroSize,
  toImageFit,
  toImageShape,
  toProductCardStyle,
  toProductGrid,
  toSaleBadge,
} from './layout'
import { type ResolvedImage, resolveImage } from './media'
import { getPayloadClient } from './payload'
import {
  ANNOUNCEMENT_DEFAULTS,
  ANNOUNCEMENT_STYLES,
  type AnnouncementStyle,
  BANNER_DEFAULTS,
  type BannerAccent,
  OFFER_DEFAULTS,
  type Promotions,
  toBannerAccent,
  toBannerPlacement,
  toBannerStyle,
} from './promotions'

/** Where the home page puts the hero image, when there is one. */
export const HERO_IMAGE_POSITIONS = ['beside', 'above', 'below', 'background'] as const

export type HeroImagePosition = (typeof HERO_IMAGE_POSITIONS)[number]

const isHeroImagePosition = (value: unknown): value is HeroImagePosition =>
  typeof value === 'string' && (HERO_IMAGE_POSITIONS as readonly string[]).includes(value)

/** The networks the footer can link to, in the order it shows them. */
export const SOCIAL_NETWORKS = ['facebook', 'instagram', 'tiktok'] as const

export type SocialNetwork = (typeof SOCIAL_NETWORKS)[number]

/** Which Site Settings field holds each one. */
const SOCIAL_FIELDS: Record<SocialNetwork, 'facebookUrl' | 'instagramUrl' | 'tiktokUrl'> = {
  facebook: 'facebookUrl',
  instagram: 'instagramUrl',
  tiktok: 'tiktokUrl',
}

/**
 * Site-wide copy, resolved for one locale and guaranteed non-empty.
 *
 * Everything here comes from the `site-settings` global in the admin panel,
 * with the storefront dictionary as the fallback for any field an editor has
 * left blank — so a half-filled Site Settings page still renders a complete
 * site rather than gaps.
 */
export type SiteContent = {
  brand: string
  /** Null when no logo is uploaded for this locale — render `brand` instead. */
  logo: ResolvedImage | null
  /**
   * Null when the announcement bar is switched off or has no text. Otherwise
   * the message plus the look it is drawn in — the same five styles and five
   * colours the offer banners use, since the two sit stacked on one another.
   */
  announcement: { message: string; style: AnnouncementStyle; accent: BannerAccent } | null
  /** Whether to print the brand name beside the logo. False when no logo. */
  showBrandNameWithLogo: boolean
  hero: {
    eyebrow: string
    heading: string
    subheading: string
    /** Null when no hero image is uploaded — the hero is then text alone. */
    image: ResolvedImage | null
    /** Meaningless without `image`; the home page only reads it when set. */
    imagePosition: HeroImagePosition
  }
  /**
   * The collection whose products lead the home page, or null when the shop
   * has not chosen one — in which case the home page opens onto the catalogue
   * exactly as it did before collections existed.
   *
   * Only the id and the count, not the products themselves: those are a
   * separate cached read (`getCollectionById`) tagged against products and
   * media as well, because a featured row goes stale when a price changes and
   * not only when Site Settings is saved.
   */
  featuredCollection: { id: number; limit: number } | null
  footerTagline: string
  /** Already has `{year}` and `{brand}` substituted — render it as-is. */
  footerCopyright: string
  /**
   * Where the developer credit points. Null when the field is empty, and the
   * footer then prints the same line as plain text — the credit is the wording,
   * not the link, so losing the destination should not lose the sentence.
   */
  creditUrl: string | null
  /**
   * Only the networks an editor has actually filled in, in the order the
   * footer shows them. Empty when none are set, so the footer can drop the
   * whole row rather than render a lonely heading over nothing.
   */
  social: { network: SocialNetwork; url: string }[]
  /**
   * The contact page, and the ways it offers to reach the shop.
   *
   * `enabled` gates the page itself and the footer link, so a shop that does
   * not want one has no dead route and no link to it. Everything else is
   * optional and independently so: a shop can publish a form with no phone
   * number on it, or a phone number with no WhatsApp, and the page arranges
   * itself around whatever is there.
   *
   * Note what is *not* here: where the messages are emailed. That is resolved
   * on the server at the moment a message is sent (see
   * `src/lib/contact-recipients.ts`), because it falls back through the order
   * recipients and an admin account, and none of that belongs in a value the
   * storefront renders.
   */
  contact: {
    enabled: boolean
    heading: string
    intro: string
    phone: string | null
    whatsapp: string | null
  }
  meta: {
    title: string
    description: string
  }
  /**
   * The offers currently running, with their banner wording already resolved
   * for this locale. Handed to the storefront as one object because the same
   * three numbers have to reach the banner, the bag summary and the checkout —
   * see `src/lib/promotions.ts` for what is done with them.
   */
  promotions: Promotions
  /**
   * How the storefront is arranged. Every field falls back to what the site
   * shipped with, so a shop that never opens the Layout tab is unchanged.
   */
  layout: LayoutSettings
}

/**
 * Reads the global once per request per locale.
 *
 * `depth: 1` populates the logo upload into a full Media object so we get its
 * URL and dimensions in the same round trip.
 */
const findSiteSettings = cache(
  // Two layers, doing different jobs. `unstable_cache` keeps this out of
  // Postgres across requests until an editor saves; React's `cache` de-dupes
  // the call within a single render, where the header, the footer and the page
  // all ask for site content and would otherwise each hit the data cache.
  unstable_cache(
    async (locale: Locale) => {
      const payload = await getPayloadClient()
      try {
        return await payload.findGlobal({ slug: 'site-settings', locale, depth: 1 })
      } catch (error) {
        // The global's table is created by a migration. If the storefront is
        // running against a database where that hasn't been applied yet, degrade
        // to the built-in copy rather than taking down every page on the site.
        payload.logger.error({ err: error }, 'Could not read site settings')
        return null
      }
    },
    ['site-settings'],
    // Media too: the logo and hero image are populated into this read.
    { tags: [CACHE_TAGS.siteSettings, CACHE_TAGS.media], revalidate: CACHE_TTL },
  ),
)

/** Falls back to the dictionary when an editor has left the field empty. */
const orFallback = (value: unknown, fallback: string): string =>
  typeof value === 'string' && value.trim() !== '' ? value : fallback

/**
 * A whole count from the database, or the shipped default.
 *
 * The admin field already enforces a minimum, but this global is also written
 * by migrations and can be edited straight in Postgres — and a `buyQuantity` of
 * zero would make every group in the bag free, which is a bug that costs real
 * money rather than one that renders oddly.
 */
const wholeCount = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 1 ? Math.floor(value) : fallback

/** A money figure from the database, or the shipped default. Zero is allowed. */
const moneyValue = (value: unknown, fallback: number): number =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : fallback

/**
 * Replaces `{year}` / `{brand}` placeholders in editor-written copy.
 *
 * An unknown token is left exactly as typed rather than blanked, so a typo
 * shows up as `{yaer}` in the footer — visible and obviously wrong — instead of
 * silently deleting part of the sentence.
 */
/** An optional free-text field, as either its trimmed content or nothing at all. */
const trimmedOrNull = (value: unknown): string | null =>
  typeof value === 'string' && value.trim() !== '' ? value.trim() : null

const fillTokens = (template: string, values: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (whole, token: string) => values[token] ?? whole)

export const getSiteContent = cache(async (locale: Locale): Promise<SiteContent> => {
  const dict = getDictionary(locale)
  const settings = await findSiteSettings(locale)

  // The relationship arrives as a bare id or as a populated document depending
  // on depth; the home page only needs the id either way.
  const featured = settings?.featuredCollection
  const featuredCollectionId =
    typeof featured === 'number' ? featured : typeof featured === 'object' ? featured?.id : null

  const brand = orFallback(settings?.brandName, dict.common.brand)
  // Unlike the text fields there is no dictionary fallback for the logo — the
  // header falls back to the brand name instead.
  const logo = resolveImage(settings?.logo, brand)

  // An explicit `false` hides the bar; `undefined` (never saved) leaves it on,
  // matching how the site behaved before this was configurable.
  const announcementOn = settings?.announcementEnabled !== false
  const announcement = orFallback(settings?.announcementText, dict.announcement)

  // --- The offers -----------------------------------------------------------
  // Read here rather than at each call site so the banner, the bag summary and
  // the checkout are all quoting one resolved answer. Everything is validated
  // on the way out: these numbers are arithmetic on money, not display copy.
  const deliveryRate = moneyValue(settings?.deliveryRate, OFFER_DEFAULTS.deliveryRate)

  // Opt-in, unlike the delivery offer below. Nothing should start giving stock
  // away because a column defaulted that way.
  const freeItemOn = settings?.freeItemEnabled === true
  const buyQuantity = wholeCount(settings?.freeItemBuyQuantity, OFFER_DEFAULTS.freeItemBuyQuantity)
  const freeQuantity = wholeCount(
    settings?.freeItemFreeQuantity,
    OFFER_DEFAULTS.freeItemFreeQuantity,
  )
  const groupSize = buyQuantity + freeQuantity

  // `!== false` rather than `=== true`: the storefront advertised free delivery
  // over a threshold long before it was a field, so a row saved before this
  // existed keeps doing what the shop already promised.
  const freeDeliveryOn = settings?.freeDeliveryEnabled !== false
  const threshold = moneyValue(
    settings?.freeDeliveryThreshold,
    OFFER_DEFAULTS.freeDeliveryThreshold,
  )
  const thresholdText = formatPrice(threshold, locale)

  return {
    brand,
    logo,
    announcement: announcementOn
      ? {
          message: announcement,
          // Narrowed against the announcement subset rather than the full
          // banner list: a row hand-edited to 'popup' would otherwise render a
          // dismissible standing message, which is a contradiction.
          style: (ANNOUNCEMENT_STYLES as readonly string[]).includes(
            settings?.announcementStyle ?? '',
          )
            ? (settings?.announcementStyle as AnnouncementStyle)
            : ANNOUNCEMENT_DEFAULTS.style,
          accent: toBannerAccent(settings?.announcementAccent, ANNOUNCEMENT_DEFAULTS.accent),
        }
      : null,
    // Only meaningful alongside a logo; without one the brand name is already
    // what the header prints, and this would be asking to print it twice.
    showBrandNameWithLogo: Boolean(logo && settings?.showBrandNameWithLogo),
    hero: {
      eyebrow: orFallback(settings?.heroEyebrow, dict.home.eyebrow),
      heading: orFallback(settings?.heroHeading, dict.home.heading),
      subheading: orFallback(settings?.heroSubheading, dict.home.subheading),
      // No dictionary fallback and no bundled default: an empty upload means
      // the shop has no hero image, and the page renders the copy alone.
      image: resolveImage(settings?.heroImage, ''),
      // Rows saved before this field existed have no position at all, and an
      // unrecognised one could arrive from a hand-edited database.
      imagePosition: isHeroImagePosition(settings?.heroImagePosition)
        ? settings.heroImagePosition
        : 'beside',
    },
    featuredCollection: featuredCollectionId
      ? {
          id: featuredCollectionId,
          // Clamped rather than trusted: the admin field bounds it, but this
          // global is also written by migrations and can be edited straight in
          // Postgres, and a limit of 0 would render a heading over nothing.
          limit: Math.min(24, Math.max(1, Math.floor(settings?.featuredCollectionLimit || 8))),
        }
      : null,
    footerTagline: orFallback(settings?.footerTagline, dict.footer.tagline),
    // The editor writes the wording; the year and brand are filled in here so
    // the line can't go stale in January or contradict a renamed shop.
    footerCopyright: fillTokens(
      orFallback(settings?.footerCopyright, dict.footer.rights('{year}', '{brand}')),
      { year: String(new Date().getFullYear()), brand },
    ),
    creditUrl:
      typeof settings?.creditUrl === 'string' && settings.creditUrl.trim() !== ''
        ? settings.creditUrl.trim()
        : null,
    social: SOCIAL_NETWORKS.flatMap((network) => {
      const url = settings?.[SOCIAL_FIELDS[network]]
      // A blank field means "we are not on this network", which is different
      // from "we are, but the link is broken" — so it is dropped rather than
      // rendered as a dead icon.
      return typeof url === 'string' && url.trim() !== '' ? [{ network, url: url.trim() }] : []
    }),
    contact: {
      // `=== true` rather than `!== false`: a column that is null — hand-edited,
      // or restored from a backup taken before this existed — reads as off, and
      // a contact page nobody has configured is worse than none. The migration
      // backfills `true` onto the existing row, so an upgrading shop gets the
      // page immediately and switches it off here if it does not want one.
      enabled: settings?.contactEnabled === true,
      heading: orFallback(settings?.contactHeading, dict.contact.heading),
      intro: orFallback(settings?.contactIntro, dict.contact.intro),
      phone: trimmedOrNull(settings?.contactPhone),
      whatsapp: trimmedOrNull(settings?.contactWhatsApp),
    },
    meta: {
      title: orFallback(settings?.metaTitle, dict.meta.title),
      description: orFallback(settings?.metaDescription, dict.meta.description),
    },
    layout: {
      header: toHeaderLayout(settings?.headerLayout, LAYOUT_DEFAULTS.header),
      contentWidth: toContentWidth(settings?.contentWidth, LAYOUT_DEFAULTS.contentWidth),
      corners: toCornerStyle(settings?.cornerStyle, LAYOUT_DEFAULTS.corners),
      footer: toFooterStyle(settings?.footerStyle, LAYOUT_DEFAULTS.footer),
      headingFont: toHeadingFont(settings?.headingFont, LAYOUT_DEFAULTS.headingFont),
      accent: toBrandAccent(settings?.brandAccent, LAYOUT_DEFAULTS.accent),
      buttons: toButtonStyle(settings?.buttonStyle, LAYOUT_DEFAULTS.buttons),
      saleBadge: toSaleBadge(settings?.saleBadgeColor, LAYOUT_DEFAULTS.saleBadge),
      productGrid: toProductGrid(settings?.productGrid, LAYOUT_DEFAULTS.productGrid),
      productCard: toProductCardStyle(settings?.productCardStyle, LAYOUT_DEFAULTS.productCard),
      imageFit: toImageFit(settings?.productImageFit, LAYOUT_DEFAULTS.imageFit),
      imageShape: toImageShape(settings?.productImageShape, LAYOUT_DEFAULTS.imageShape),
      cardHover: toCardHover(settings?.productCardHover, LAYOUT_DEFAULTS.cardHover),
      heroSize: toHeroSize(settings?.heroSize, LAYOUT_DEFAULTS.heroSize),
    },
    promotions: {
      deliveryRate,
      freeItem: freeItemOn
        ? {
            buyQuantity,
            freeQuantity,
            groupSize,
            // Same two-step as the footer's copyright line: the editor owns the
            // sentence, the numbers are filled in here. Leaving the field empty
            // hands the whole sentence to the dictionary, which writes it from
            // those same numbers — so a shop that switches from "buy 4" to
            // "buy 3" never has to remember to go and edit the wording too.
            message: fillTokens(
              orFallback(
                settings?.freeItemText,
                dict.offers.freeItemBanner(buyQuantity, freeQuantity, groupSize),
              ),
              {
                buy: String(buyQuantity),
                free: String(freeQuantity),
                total: String(groupSize),
              },
            ),
            look: {
              style: toBannerStyle(settings?.freeItemStyle, BANNER_DEFAULTS.freeItem.style),
              accent: toBannerAccent(settings?.freeItemAccent, BANNER_DEFAULTS.freeItem.accent),
              placement: toBannerPlacement(settings?.freeItemPlacement, 'everywhere'),
            },
          }
        : null,
      freeDelivery: freeDeliveryOn
        ? {
            threshold,
            // The tokens arrive already formatted as prices, so an editor writes
            // "Spend {amount} and we deliver free" and gets "$75.00" in the
            // shopper's own number formatting rather than a bare 75.
            message: fillTokens(
              orFallback(settings?.freeDeliveryText, dict.offers.freeDeliveryBanner(thresholdText)),
              { amount: thresholdText, rate: formatPrice(deliveryRate, locale) },
            ),
            look: {
              style: toBannerStyle(settings?.freeDeliveryStyle, BANNER_DEFAULTS.freeDelivery.style),
              accent: toBannerAccent(
                settings?.freeDeliveryAccent,
                BANNER_DEFAULTS.freeDelivery.accent,
              ),
              placement: toBannerPlacement(settings?.freeDeliveryPlacement, 'everywhere'),
            },
          }
        : null,
    },
  }
})
