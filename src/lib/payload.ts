import config from '@payload-config'
import { getPayload } from 'payload'
import { cache } from 'react'

/**
 * Returns a ready-to-use Payload instance for the Local API.
 *
 * The Local API talks to the database directly (no HTTP), so we can call it
 * straight from Server Components. `cache` (from React) ensures we reuse a
 * single instance per request instead of re-initialising Payload each call.
 */
export const getPayloadClient = cache(async () => getPayload({ config }))
