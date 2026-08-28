import { NextResponse, type NextRequest } from 'next/server'

import { DEFAULT_LOCALE, LOCALES, type Locale, isLocale } from '@/i18n/config'

const LOCALE_COOKIE = 'NEXT_LOCALE'

/**
 * Picks a locale from the `Accept-Language` header.
 *
 * Parses the quality values (`ar;q=0.9, en;q=0.8`) and returns the best
 * supported match, comparing on the primary subtag so `ar-EG` matches `ar`.
 */
function localeFromHeader(header: string | null): Locale | null {
  if (!header) return null

  const ranked = header
    .split(',')
    .map((part) => {
      const [tag, ...params] = part.trim().split(';')
      const q = params.find((p) => p.trim().startsWith('q='))
      return { tag: tag.trim().toLowerCase(), q: q ? Number(q.split('=')[1]) || 0 : 1 }
    })
    .filter((entry) => entry.tag)
    .sort((a, b) => b.q - a.q)

  for (const { tag } of ranked) {
    const primary = tag.split('-')[0]
    const match = LOCALES.find((locale) => locale === primary)
    if (match) return match
  }
  return null
}

const AUTH_COOKIE = 'payload-token'
const ADMIN_COLLECTION = 'users'

/**
 * Which collection a Payload auth token belongs to, or null.
 *
 * The signature is deliberately not checked: this only decides whether to clear
 * a cookie and redirect to a login page, so a forged token buys nothing beyond
 * logging yourself out. Anything that grants access is verified by Payload.
 */
function collectionFromToken(token: string | undefined): string | null {
  if (!token) return null
  try {
    const payload = token.split('.')[1]
    if (!payload) return null
    const json = JSON.parse(Buffer.from(payload, 'base64').toString('utf8')) as {
      collection?: unknown
    }
    return typeof json.collection === 'string' ? json.collection : null
  } catch {
    return null
  }
}

// Next.js 16 renamed the `middleware` file convention to `proxy`; the export
// name must match the filename.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

  /**
   * Escape hatch for a loop the admin panel cannot get itself out of.
   *
   * Payload names its auth cookie `<cookiePrefix>-token` globally, with no
   * per-collection override, so storefront customers and admin staff share one
   * cookie: signing in as a customer silently replaces any admin session. Visit
   * /admin after that and you get "this user does not have access to the admin
   * panel" — and the Log out button links to /admin/logout, whose view calls
   * /api/users/logout, which answers 400 "No User" and sets no cookie. The
   * customer token survives, /admin rejects it again, and the button leads
   * straight back to the same screen forever.
   *
   * When the token belongs to some other collection, clear it here and send the
   * visitor to the login screen. A genuine admin logout is left entirely to
   * Payload, which also revokes the session server-side.
   */
  if (pathname === '/admin/logout') {
    const collection = collectionFromToken(request.cookies.get(AUTH_COOKIE)?.value)
    if (collection && collection !== ADMIN_COLLECTION) {
      const response = NextResponse.redirect(new URL('/admin/login', request.url))
      response.cookies.delete(AUTH_COOKIE)
      return response
    }
    return NextResponse.next()
  }

  // Already locale-prefixed (/en/..., /ar/...) — nothing to do.
  const firstSegment = pathname.split('/')[1]
  if (isLocale(firstSegment)) {
    const response = NextResponse.next()
    // Remember the choice so a later visit to "/" lands in the same language.
    response.cookies.set(LOCALE_COOKIE, firstSegment, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
    })
    return response
  }

  // An explicit past choice wins over the browser's header.
  const cookieLocale = request.cookies.get(LOCALE_COOKIE)?.value
  const locale = isLocale(cookieLocale)
    ? cookieLocale
    : (localeFromHeader(request.headers.get('accept-language')) ?? DEFAULT_LOCALE)

  const url = request.nextUrl.clone()
  url.pathname = `/${locale}${pathname === '/' ? '' : pathname}`
  url.search = search
  return NextResponse.redirect(url)
}

export const config = {
  /**
   * Run on storefront routes only. Everything Payload owns (/admin, /api), the
   * Stripe routes and the storefront's own API routes must keep their
   * unprefixed paths — Stripe posts webhooks to a fixed URL, the admin panel
   * builds its own links, and a POST that gets locale-prefixed here comes back
   * as a 307 the caller never asked for. Any new top-level route handler needs
   * adding here too. The trailing `.*\..*` clause skips anything with a file
   * extension (favicons, images).
   *
   * `icon` is listed by name because it has no extension to be skipped by that
   * clause: the generated tab icon is served from `/icon`, and a browser
   * fetching it has no locale in scope, so prefixing it sends the request to
   * `/en/icon` — a route that does not exist. The static `icon.svg` this
   * replaced never hit the problem, having an extension to hide behind.
   */
  matcher: [
    '/((?!api|admin|icon|checkout-session|place-order|contact-message|cart-revalidate|account-password|stripe-webhook|_next/static|_next/image|favicon.ico|.*\\..*).*)',
    // The one admin path this proxy handles — see the logout note above.
    '/admin/logout',
  ],
}
