import type { Dictionary } from '@/i18n'

/**
 * The delivery details a shopper fills in, and what counts as valid.
 *
 * Written once and imported by both sides on purpose. The browser uses it to
 * mark a field red before anything is sent; `/place-order` uses the same
 * function to decide whether to write the order at all. Two copies of these
 * rules would drift, and the way they drift is that the browser accepts
 * something the server then rejects with a message nobody can act on.
 *
 * Nothing here trusts the client — the server-side call is the one that
 * decides. The browser's run is a courtesy that saves a round trip.
 */

/** Every field on the form, as typed. */
export type CheckoutDetails = {
  fullName: string
  phone: string
  email: string
  /** The chosen governorate's document id, as a string from the <select>. */
  governorate: string
  city: string
  street: string
  building: string
  landmark: string
  notes: string
}

export const EMPTY_CHECKOUT_DETAILS: CheckoutDetails = {
  fullName: '',
  phone: '',
  email: '',
  governorate: '',
  city: '',
  street: '',
  building: '',
  landmark: '',
  notes: '',
}

/**
 * Length caps, matched to the columns behind them.
 *
 * Generous rather than tight: the point is to stop a paste of an entire
 * document reaching the database and the email, not to second-guess how long
 * an address in Sohag legitimately is.
 */
export const FIELD_MAX = {
  fullName: 120,
  phone: 24,
  email: 254,
  city: 120,
  street: 240,
  building: 120,
  landmark: 160,
  notes: 1000,
} as const

/** Which fields cannot be left blank. `landmark` and `notes` are optional. */
export type RequiredField = 'fullName' | 'phone' | 'email' | 'governorate' | 'city' | 'street'

/** A message per field that failed, keyed by field name. Empty when valid. */
export type CheckoutErrors = Partial<Record<keyof CheckoutDetails, string>>

/**
 * Reduces an Egyptian mobile number to its canonical `01XXXXXXXXX` form, or
 * null if it is not one.
 *
 * Shoppers write the same number half a dozen ways — `0100 123 4567`,
 * `+20 100 123 4567`, `0020100...`, with dashes, with the leading zero dropped
 * after a country code. All of those are the same eleven digits, and the shop
 * needs them stored one way so the number in the admin panel can be dialled
 * without being retyped.
 *
 * Mobile specifically, not landlines: the whole workflow is a confirmation call
 * or a WhatsApp message to the person who placed the order, and a desk phone in
 * an office they left at five is not that. The four valid prefixes are the
 * Egyptian networks — 010 Vodafone, 011 Etisalat, 012 Orange, 015 WE.
 */
export function normalizeEgyptPhone(raw: string): string | null {
  // Everything a person might use as a separator, plus the parentheses some
  // keypads insert around an area code.
  const digits = raw.replace(/[\s\-().]/g, '')

  // Strip whichever way the country code was written, if it was.
  const national = digits
    .replace(/^\+20/, '')
    .replace(/^0020/, '')
    .replace(/^20(?=1[0125]\d{8}$)/, '')
    // A number given as +20 10... has already lost its national leading zero.
    .replace(/^(?=1[0125]\d{8}$)/, '0')

  return /^01[0125]\d{8}$/.test(national) ? national : null
}

/** Deliberately loose — an address that bounces is the shopper's to correct. */
const EMAIL_PATTERN = /^[^@\s]+@[^@\s.]+\.[^@\s]+$/

/**
 * Checks a filled-in form and returns a message per bad field.
 *
 * Takes the dictionary rather than importing one, so the same call produces
 * Arabic messages for an Arabic shopper on the client and English ones in a
 * server log — and so this module stays free of the locale plumbing.
 */
export function validateCheckoutDetails(
  details: CheckoutDetails,
  dict: Dictionary,
): CheckoutErrors {
  const errors: CheckoutErrors = {}
  const copy = dict.checkoutForm

  const required: RequiredField[] = ['fullName', 'phone', 'email', 'governorate', 'city', 'street']
  for (const field of required) {
    if (!details[field]?.trim()) errors[field] = copy.errors.required
  }

  for (const [field, max] of Object.entries(FIELD_MAX) as [keyof typeof FIELD_MAX, number][]) {
    if (details[field] && details[field].trim().length > max) {
      errors[field] = copy.errors.tooLong(max)
    }
  }

  if (!errors.phone && !normalizeEgyptPhone(details.phone)) {
    errors.phone = copy.errors.phone
  }
  if (!errors.email && !EMAIL_PATTERN.test(details.email.trim())) {
    errors.email = copy.errors.email
  }
  if (!errors.governorate && !Number.isInteger(Number(details.governorate))) {
    errors.governorate = copy.errors.required
  }

  return errors
}

/** Trims every field, so what is validated is what gets stored. */
export function trimDetails(details: CheckoutDetails): CheckoutDetails {
  return Object.fromEntries(
    Object.entries(details).map(([key, value]) => [
      key,
      typeof value === 'string' ? value.trim() : '',
    ]),
  ) as CheckoutDetails
}

/**
 * Coerces an untrusted request body into a `CheckoutDetails`.
 *
 * Every field is forced to a string and cut to its cap before validation sees
 * it, so a nested object, a number, or a megabyte of text arriving in `notes`
 * becomes an ordinary invalid form rather than something that reaches Postgres.
 */
export function parseCheckoutDetails(input: unknown): CheckoutDetails {
  const source = (input ?? {}) as Record<string, unknown>
  const read = (key: keyof CheckoutDetails, max: number): string =>
    typeof source[key] === 'string' ? source[key].trim().slice(0, max) : ''

  return {
    fullName: read('fullName', FIELD_MAX.fullName),
    phone: read('phone', FIELD_MAX.phone),
    email: read('email', FIELD_MAX.email),
    // Not length-capped like the rest — it is an id, and it is checked for
    // being an integer by the validator above.
    governorate: read('governorate', 32),
    city: read('city', FIELD_MAX.city),
    street: read('street', FIELD_MAX.street),
    building: read('building', FIELD_MAX.building),
    landmark: read('landmark', FIELD_MAX.landmark),
    notes: read('notes', FIELD_MAX.notes),
  }
}
