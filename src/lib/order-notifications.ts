import type { Payload } from 'payload'

import { type Locale, toLocale } from '@/i18n'

/**
 * Who hears about a new order, and in which language.
 *
 * With online payment switched off an order is not money in the bank — it is a
 * phone call somebody has to make. If that email goes nowhere the order is
 * simply lost, so this resolves through three sources rather than trusting any
 * one of them to be filled in:
 *
 *   1. Site Settings → Orders, where a shop owner can add and change addresses
 *      without touching the deployment.
 *   2. `ORDER_NOTIFICATION_EMAIL`, for a shop that would rather pin it to the
 *      environment — or for the window before anyone has opened Site Settings.
 *   3. The oldest admin account, which by definition exists: somebody had to
 *      create it to reach the panel at all.
 *
 * Only if all three come back empty does a new order go unannounced, and the
 * caller logs loudly when that happens.
 */
export type OrderNotification = {
  recipients: string[]
  /** The language the shop's own copy of the email is written in. */
  locale: Locale
}

/** Trims, lowercases, and drops anything that is not plausibly an address. */
const cleanAddresses = (values: readonly (string | null | undefined)[]): string[] => {
  const seen = new Set<string>()
  for (const value of values) {
    const address = value?.trim().toLowerCase()
    // Deliberately not a full RFC 5322 check — Payload's `email` field already
    // validated what came from the panel, and this only needs to catch a blank
    // row or an environment variable someone left as a placeholder.
    if (!address || !/^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(address)) continue
    seen.add(address)
  }
  return [...seen]
}

export async function resolveOrderNotification(payload: Payload): Promise<OrderNotification> {
  // Uncached and read fresh: this runs once per order, and an owner who just
  // changed the address they receive orders at should not have to wait out a
  // cache entry to find out whether it worked.
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const locale = toLocale(settings?.orderNotificationLocale)

  const configured = cleanAddresses(
    (settings?.orderNotificationEmails ?? []).map((row) => row.address),
  )
  if (configured.length > 0) return { recipients: configured, locale }

  const fromEnv = cleanAddresses((process.env.ORDER_NOTIFICATION_EMAIL ?? '').split(','))
  if (fromEnv.length > 0) return { recipients: fromEnv, locale }

  // Last resort. `sort: 'createdAt'` picks the account that was there first,
  // which is the one most likely to belong to whoever runs the shop rather than
  // to a colleague added later.
  const { docs } = await payload.find({
    collection: 'users',
    limit: 1,
    depth: 0,
    sort: 'createdAt',
  })
  return { recipients: cleanAddresses([docs[0]?.email]), locale }
}
