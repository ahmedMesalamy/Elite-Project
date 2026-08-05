import { cache } from 'react'

import { type Locale, getDictionary } from '@/i18n'

import { type ResolvedImage, resolveImage } from './media'
import { getPayloadClient } from './payload'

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
  hero: {
    eyebrow: string
    heading: string
    subheading: string
  }
  footerTagline: string
  /** Already has `{year}` and `{brand}` substituted — render it as-is. */
  footerCopyright: string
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
const findSiteSettings = cache(async (locale: Locale) => {
  const payload = await getPayloadClient()
  try {
    return await payload.findGlobal({ slug: 'site-settings', locale, depth: 1 })
  } catch (error) {
    // The global's table is created by a migration. If the storefront is
    // running against a database where that hasn't been applied yet, degrade to
    // the built-in copy rather than taking down every page on the site.
    payload.logger.error({ err: error }, 'Could not read site settings')
    return null
  }
})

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
    hero: {
      eyebrow: orFallback(settings?.heroEyebrow, dict.home.eyebrow),
      heading: orFallback(settings?.heroHeading, dict.home.heading),
      subheading: orFallback(settings?.heroSubheading, dict.home.subheading),
    },
    footerTagline: orFallback(settings?.footerTagline, dict.footer.tagline),
    // The editor writes the wording; the year and brand are filled in here so
    // the line can't go stale in January or contradict a renamed shop.
    footerCopyright: fillTokens(
      orFallback(settings?.footerCopyright, dict.footer.rights('{year}', '{brand}')),
      { year: String(new Date().getFullYear()), brand },
    ),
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
