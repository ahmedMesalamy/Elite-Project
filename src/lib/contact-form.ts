import type { Dictionary } from '@/i18n'

/**
 * What a contact message is, and what counts as valid.
 *
 * Written once and imported by both sides, exactly as `checkout-form.ts` is:
 * the browser marks a field red before anything is sent, and
 * `/contact-message` runs the same function to decide whether to write the row
 * at all. Two copies of these rules drift, and the way they drift is that the
 * browser accepts something the server then rejects with a message nobody can
 * act on.
 *
 * Nothing here trusts the client. The server-side call is the one that decides.
 */

export type ContactDetails = {
  name: string
  email: string
  /** Optional — plenty of people would rather be emailed back. */
  phone: string
  subject: string
  message: string
  /**
   * The honeypot, which a person never sees and never fills in.
   *
   * It is part of the typed shape rather than plucked out of the raw body so
   * that it cannot be forgotten: the parser fills it, the validator reads it,
   * and the route's only job is to notice it was non-empty. See `looksLikeBot`.
   */
  website: string
}

export const EMPTY_CONTACT_DETAILS: ContactDetails = {
  name: '',
  email: '',
  phone: '',
  subject: '',
  message: '',
  website: '',
}

/**
 * Length caps, matched to the columns behind them.
 *
 * Generous rather than tight — the point is to stop a paste of an entire
 * document reaching the database and the email, not to second-guess how much
 * somebody legitimately has to say.
 */
export const CONTACT_MAX = {
  name: 120,
  email: 254,
  phone: 32,
  subject: 160,
  message: 4000,
} as const

/** How short a message can be before it is not a message. */
export const MESSAGE_MIN = 10

export type ContactErrors = Partial<Record<keyof ContactDetails, string>>

/** Deliberately loose — an address that bounces is the sender's to correct. */
const EMAIL_PATTERN = /^[^@\s]+@[^@\s.]+\.[^@\s]+$/

/**
 * Checks a filled-in form and returns a message per bad field.
 *
 * Takes the dictionary rather than importing one, so the same call produces
 * Arabic messages for an Arabic shopper on the client and English ones in a
 * server log — and so this module stays free of the locale plumbing.
 */
export function validateContactDetails(details: ContactDetails, dict: Dictionary): ContactErrors {
  const errors: ContactErrors = {}
  const copy = dict.contact.errors

  for (const field of ['name', 'email', 'subject', 'message'] as const) {
    if (!details[field].trim()) errors[field] = copy.required
  }

  for (const [field, max] of Object.entries(CONTACT_MAX) as [keyof typeof CONTACT_MAX, number][]) {
    if (details[field].trim().length > max) errors[field] = copy.tooLong(max)
  }

  if (!errors.email && !EMAIL_PATTERN.test(details.email.trim())) {
    errors.email = copy.email
  }
  // Checked only once the field has something in it, so an empty box says
  // "this is required" rather than "this is too short", which is the more
  // useful of the two things to be told.
  if (!errors.message && details.message.trim().length < MESSAGE_MIN) {
    errors.message = copy.tooShort(MESSAGE_MIN)
  }

  return errors
}

/**
 * Coerces an untrusted request body into a `ContactDetails`.
 *
 * Every field is forced to a string and cut to its cap before validation sees
 * it, so a nested object, a number, or a megabyte of text arriving in `message`
 * becomes an ordinary invalid form rather than something that reaches Postgres.
 */
export function parseContactDetails(input: unknown): ContactDetails {
  const source = (input ?? {}) as Record<string, unknown>
  const read = (key: keyof ContactDetails, max: number): string =>
    typeof source[key] === 'string' ? source[key].trim().slice(0, max) : ''

  return {
    name: read('name', CONTACT_MAX.name),
    email: read('email', CONTACT_MAX.email),
    phone: read('phone', CONTACT_MAX.phone),
    subject: read('subject', CONTACT_MAX.subject),
    message: read('message', CONTACT_MAX.message),
    // Capped like the rest so a bot that stuffs it cannot make the log entry
    // enormous. Its content is never used for anything but this check.
    website: read('website', 200),
  }
}

/**
 * Whether the submission came from something filling in every field it found.
 *
 * The honeypot is a real input, positioned off-screen and marked
 * `aria-hidden` with `tabindex="-1"` and `autocomplete="off"`, so no person and
 * no screen reader is ever offered it. Anything that arrives with it filled in
 * walked the DOM and typed into everything, which is a bot.
 *
 * Not a defence against a determined attacker — one who reads the form once can
 * step around it. It is a filter for the indiscriminate traffic that makes up
 * essentially all of the spam a small shop's contact form receives, and it
 * costs a shopper nothing, which is more than can be said for a CAPTCHA.
 */
export const looksLikeBot = (details: ContactDetails): boolean => details.website !== ''
