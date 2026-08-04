import { DEFAULT_LOCALE, type Locale, LOCALE_TAGS } from '@/i18n/config'

/**
 * Formats a number as a price string in the shopper's language.
 *
 *   en -> "$29.99"       ar -> "‏29.99 US$"
 *
 * Digits are forced to `latn` (0-9) rather than the Arabic-Indic set (٠-٩) that
 * `ar-EG` would otherwise pick. Prices sit next to Stripe's checkout, order
 * confirmations and receipts, all of which render Latin digits — matching them
 * keeps a number the shopper can compare at a glance.
 */
export function formatPrice(
  price: number,
  locale: Locale = DEFAULT_LOCALE,
  currency = 'USD',
): string {
  return new Intl.NumberFormat(`${LOCALE_TAGS[locale]}-u-nu-latn`, {
    style: 'currency',
    currency,
  }).format(price)
}

/** Formats a date in the shopper's language, e.g. "4/8/2026" / "٤‏/٨‏/٢٠٢٦" -> Latin digits. */
export function formatDate(date: string | Date, locale: Locale = DEFAULT_LOCALE): string {
  const value = typeof date === 'string' ? new Date(date) : date
  return new Intl.DateTimeFormat(`${LOCALE_TAGS[locale]}-u-nu-latn`, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(value)
}
