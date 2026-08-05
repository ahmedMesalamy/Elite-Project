import { getDictionary, type Locale } from '@/i18n'

// Maps common clothing color names to a hex value for the little swatch dots.
// Freeform colors that aren't listed fall back to a neutral grey.
const COLOR_HEX: Record<string, string> = {
  white: '#f5f5f4',
  black: '#171717',
  navy: '#1e293b',
  blue: '#2563eb',
  indigo: '#3730a3',
  grey: '#9ca3af',
  gray: '#9ca3af',
  charcoal: '#374151',
  sand: '#d6cbb8',
  beige: '#e3d5b8',
  cream: '#f5f0e1',
  khaki: '#b3a06a',
  brown: '#78350f',
  olive: '#4d5320',
  green: '#16a34a',
  red: '#dc2626',
  pink: '#ec4899',
  yellow: '#eab308',
  orange: '#ea580c',
  purple: '#7c3aed',
}

export function colorToHex(name: string): string {
  return COLOR_HEX[name.trim().toLowerCase()] ?? '#d4d4d8'
}

/**
 * The colours a variant may be stored as, in their canonical spelling.
 *
 * Derived from COLOR_HEX rather than written out again, so a colour can never
 * exist as an option without a swatch to draw it with. The storefront also
 * needs a translation for each one — see `colors` in src/i18n/dictionaries.
 *
 * Case matters more than it looks: variant colours are grouped by exact string
 * to build the colour filter, so "Black" and "black" would list twice under one
 * translated label and each filter only half the products. `canonicalColor`
 * folds any casing back onto one spelling before it reaches the database.
 */
export const CANONICAL_COLORS: string[] = Object.keys(COLOR_HEX).map(
  (name) => name[0].toUpperCase() + name.slice(1),
)

/** The canonical spelling of a colour, or null if it isn't one we can render. */
export function canonicalColor(value: string): string | null {
  const key = value.trim().toLowerCase()
  if (!(key in COLOR_HEX)) return null
  return key[0].toUpperCase() + key.slice(1)
}

/**
 * The display name for a stored color in the shopper's language.
 *
 * Colors are stored unlocalized (one canonical English value per variant) so
 * that filter URLs, cart line ids and Stripe line items stay stable across
 * languages — only the label the shopper reads changes. A color the dictionary
 * doesn't know is shown as-is rather than hidden.
 */
export function colorLabel(name: string, locale: Locale): string {
  return getDictionary(locale).colors[name.trim().toLowerCase()] ?? name
}
