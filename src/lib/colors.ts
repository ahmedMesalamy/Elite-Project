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
