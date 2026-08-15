import { unstable_cache } from 'next/cache'
import { cache } from 'react'

import { type Locale, getDictionary } from '@/i18n'

import { CACHE_TAGS, CACHE_TTL } from './cache'
import { type ResolvedImage, resolveImage } from './media'
import { getPayloadClient } from './payload'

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
  /** Null when the announcement bar is switched off or has no text. */
  announcement: string | null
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
  meta: {
    title: string
    description: string
  }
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
 * Replaces `{year}` / `{brand}` placeholders in editor-written copy.
 *
 * An unknown token is left exactly as typed rather than blanked, so a typo
 * shows up as `{yaer}` in the footer — visible and obviously wrong — instead of
 * silently deleting part of the sentence.
 */
const fillTokens = (template: string, values: Record<string, string>): string =>
  template.replace(/\{(\w+)\}/g, (whole, token: string) => values[token] ?? whole)

export const getSiteContent = cache(async (locale: Locale): Promise<SiteContent> => {
  const dict = getDictionary(locale)
  const settings = await findSiteSettings(locale)

  const brand = orFallback(settings?.brandName, dict.common.brand)
  // Unlike the text fields there is no dictionary fallback for the logo — the
  // header falls back to the brand name instead.
  const logo = resolveImage(settings?.logo, brand)

  // An explicit `false` hides the bar; `undefined` (never saved) leaves it on,
  // matching how the site behaved before this was configurable.
  const announcementOn = settings?.announcementEnabled !== false
  const announcement = orFallback(settings?.announcementText, dict.announcement)

  return {
    brand,
    logo,
    announcement: announcementOn ? announcement : null,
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
    meta: {
      title: orFallback(settings?.metaTitle, dict.meta.title),
      description: orFallback(settings?.metaDescription, dict.meta.description),
    },
  }
})
