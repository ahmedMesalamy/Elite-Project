import Stripe from 'stripe'

let cached: Stripe | null = null

/**
 * Lazily create (and cache) the Stripe client.
 *
 * We build it on first use rather than at import time because the Stripe SDK
 * throws if the secret key is missing — doing that lazily lets the app boot
 * without keys and lets our routes return a clean error instead of crashing.
 */
export function getStripe(): Stripe {
  if (cached) return cached
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is not set. Add it to .env to enable checkout.')
  }
  cached = new Stripe(key)
  return cached
}
