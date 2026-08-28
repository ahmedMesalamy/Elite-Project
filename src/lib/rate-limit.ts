/**
 * A small in-process rate limiter, for endpoints anyone on the internet can
 * post to.
 *
 * ## What this is and is not
 *
 * It is a fixed window per key held in a `Map`, and its honest limitation is
 * that the map lives in one server process. On Vercel that means one lambda
 * instance: a burst spread across several instances gets a fresh allowance on
 * each, and every allowance resets on a cold start. So this is not a security
 * control and nothing that matters should depend on it.
 *
 * What it does do is bound the ordinary case — one script hammering one
 * endpoint from one address lands on one warm instance and is cut off after a
 * handful of requests. Combined with the form's honeypot that removes
 * essentially all of the automated traffic a small shop's contact form sees,
 * for no dependency, no shared store, and nothing asked of a real shopper.
 *
 * If the shop ever needs a real limit — a paid plan, a serious spam problem —
 * the replacement is a shared counter in Postgres or Redis behind this same
 * function signature, and no caller changes.
 */

type Window = { count: number; resetAt: number }

const windows = new Map<string, Window>()

/**
 * Drops expired entries so the map cannot grow without bound.
 *
 * Called on each check rather than on a timer: an interval would keep a
 * serverless instance's event loop referenced, and there is no work to do here
 * except when a request arrives anyway. The scan is over live keys only, which
 * for a single instance's traffic is small.
 */
function sweep(now: number): void {
  if (windows.size < 512) return
  for (const [key, window] of windows) {
    if (window.resetAt <= now) windows.delete(key)
  }
}

export type RateLimitResult = {
  ok: boolean
  /** Seconds until the window resets — for a `Retry-After` header. */
  retryAfter: number
}

export function rateLimit(key: string, limit: number, windowMs: number): RateLimitResult {
  const now = Date.now()
  sweep(now)

  const existing = windows.get(key)
  if (!existing || existing.resetAt <= now) {
    windows.set(key, { count: 1, resetAt: now + windowMs })
    return { ok: true, retryAfter: 0 }
  }

  existing.count += 1
  const retryAfter = Math.max(1, Math.ceil((existing.resetAt - now) / 1000))
  return { ok: existing.count <= limit, retryAfter }
}

/**
 * The client's address, as far as it can be known behind a proxy.
 *
 * `x-forwarded-for` is a client-settable header that only means anything
 * because Vercel overwrites it at the edge, so the *first* entry is the one to
 * read — entries appended after it are hops, and entries a client puts there
 * themselves end up behind the one the edge wrote.
 *
 * Everything unresolvable collapses to one shared key rather than to "no
 * limit". A caller with no discoverable address then shares an allowance with
 * every other such caller, which is the safe direction to fail in for a form
 * nobody has to be logged in to use.
 */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for')
  const first = forwarded?.split(',')[0]?.trim()
  return first || request.headers.get('x-real-ip')?.trim() || 'unknown'
}
