import { unstable_cache } from 'next/cache'
import type { Payload } from 'payload'

import type { Locale } from '@/i18n/config'

import { CACHE_TAGS, CACHE_TTL } from './cache'
import type { DeliveryZone } from './governorates'
import { getPayloadClient } from './payload'

/**
 * Reading the governorate list, in the two places that need it.
 *
 * The checkout page renders the dropdown from `getDeliveryZones`, cached
 * because every shopper who reaches checkout asks for the same 27 rows and they
 * change a few times a year. The order-placing route uses `findDeliveryZone`
 * instead — an uncached read of the single row the shopper chose, because that
 * is the number being charged and it must be the one in the database right now,
 * not the one a cache entry remembers.
 *
 * Same split, and the same reason, as the product prices in `/place-order`:
 * cached for display, re-read for money.
 */

/** Turns a Payload row into the shape the storefront works in. */
const toZone = (doc: {
  id: number
  code: string
  name: string
  deliveryFee: number
  estimate?: string | null
}): DeliveryZone => ({
  id: doc.id,
  code: doc.code,
  name: doc.name,
  deliveryFee: doc.deliveryFee ?? 0,
  // Blank and absent are the same thing to the storefront, which either prints
  // an estimate or omits the line.
  estimate: doc.estimate?.trim() ? doc.estimate.trim() : null,
})

async function readDeliveryZones(locale: Locale): Promise<DeliveryZone[]> {
  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'governorates',
    where: { enabled: { equals: true } },
    // The dropdown is the whole list or it is wrong; 27 rows is one page.
    limit: 100,
    depth: 0,
    locale,
    // `sortOrder` is the editor's arrangement, `name` breaks ties so a shop
    // that never touches the numbers still gets an alphabetical list rather
    // than whatever order the rows were inserted in.
    sort: ['sortOrder', 'name'],
  })
  return docs.map(toZone)
}

/**
 * Every governorate the shop currently delivers to, in one language.
 *
 * Keyed per locale — the names are localized, so English and Arabic are two
 * different answers and must not share a cache entry.
 */
export const getDeliveryZones = unstable_cache(readDeliveryZones, ['delivery-zones'], {
  tags: [CACHE_TAGS.governorates],
  revalidate: CACHE_TTL,
})

/**
 * One governorate by id, read fresh, or null.
 *
 * Null covers all three ways a chosen governorate can fail to be chargeable —
 * it never existed, it was deleted while the shopper filled in the form, or an
 * editor switched delivery to it off in the meantime. The caller treats all
 * three the same way: refuse the order and ask for a different governorate,
 * rather than quietly falling back to a fee nobody agreed to.
 */
export async function findDeliveryZone(
  payload: Payload,
  id: number,
  locale: Locale,
): Promise<DeliveryZone | null> {
  const doc = await payload.findByID({
    collection: 'governorates',
    id,
    depth: 0,
    locale,
    disableErrors: true,
  })
  if (!doc || !doc.enabled) return null
  return toZone(doc)
}
