// The single source of truth for which languages the site speaks.
// Imported by the middleware, the Payload config, and the storefront alike —
// keep it free of server-only imports so it can run at the edge.

export const LOCALES = ['en', 'ar'] as const

export type Locale = (typeof LOCALES)[number]

export const DEFAULT_LOCALE: Locale = 'en'

/** Human-readable names, each written in its own language (for the switcher). */
export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'English',
  ar: 'العربية',
}

/**
 * Short labels for the header switcher, which has room for a chip and not a
 * word.
 *
 * Each one is written in the language it leads to, rather than both in Latin:
 * "عربي" is legible to the reader it is aimed at in a way "AR" is not, and a
 * shopper looking for Arabic scans for Arabic script rather than for a code
 * they would have to know to decode.
 */
export const LOCALE_SHORT: Record<Locale, string> = {
  en: 'EN',
  ar: 'عربي',
}

/**
 * The locale a shopper would switch to from `current`.
 *
 * Written for exactly two languages — with a third it would have to become a
 * list rather than a single "the other one", and the switcher would need to
 * become a menu.
 */
export function otherLocale(current: Locale): Locale {
  return current === 'en' ? 'ar' : 'en'
}

/** Text direction per locale — drives the `dir` attribute on <html>. */
export const LOCALE_DIR: Record<Locale, 'ltr' | 'rtl'> = {
  en: 'ltr',
  ar: 'rtl',
}

/** BCP-47 tags used for Intl date/number formatting. */
export const LOCALE_TAGS: Record<Locale, string> = {
  en: 'en-US',
  ar: 'ar-EG',
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (LOCALES as readonly string[]).includes(value)
}

/** Narrows any incoming string to a supported locale, falling back to English. */
export function toLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE
}

/**
 * Prefixes an app-relative path with the active locale.
 * `withLocale('ar', '/cart')` -> `/ar/cart`, `withLocale('en', '/')` -> `/en`.
 */
export function withLocale(locale: Locale, path = '/'): string {
  const suffix = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`
  return `/${locale}${suffix}`
}

/**
 * Swaps the locale segment of a full pathname, keeping the rest intact.
 * `/en/products/tee` + 'ar' -> `/ar/products/tee`. Used by the language switcher.
 */
export function switchLocalePath(pathname: string, next: Locale): string {
  const segments = pathname.split('/').filter(Boolean)
  if (segments.length > 0 && isLocale(segments[0])) {
    segments[0] = next
  } else {
    segments.unshift(next)
  }
  return `/${segments.join('/')}`
}
