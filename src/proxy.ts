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

// Next.js 16 renamed the `middleware` file convention to `proxy`; the export
// name must match the filename.
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl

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
   */
  matcher: [
    '/((?!api|admin|checkout-session|cart-revalidate|account-password|stripe-webhook|_next/static|_next/image|favicon.ico|.*\\..*).*)',
  ],
}
