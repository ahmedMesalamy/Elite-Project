import { headers as nextHeaders } from 'next/headers'

import type { Customer } from '@/payload-types'

import { getPayloadClient } from './payload'

/**
 * Returns the signed-in customer (from the Payload auth cookie), or null.
 * Ignores admin `users` — this is for the storefront only.
 */
export async function getCurrentCustomer(): Promise<Customer | null> {
  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: await nextHeaders() })
  if (user?.collection === 'customers') return user
  return null
}
