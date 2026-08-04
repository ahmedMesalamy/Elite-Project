'use client'

import { useConfig, useLocale, useTranslation } from '@payloadcms/ui'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, type ReactNode } from 'react'

const ONE_YEAR_IN_SECONDS = 60 * 60 * 24 * 365

/**
 * Makes the admin panel's *interface* language follow its *content* locale.
 *
 * Payload ships these as two independent controls: the "Locale" dropdown picks
 * which translation of the content you are editing, while Account → Language
 * picks the language of the panel around it. Editing Arabic content through an
 * English panel is a legitimate setup (a translator who prefers English chrome),
 * which is why Payload keeps them apart — but for this shop we want one switch,
 * so flipping Locale to العربية also turns the panel Arabic and RTL.
 *
 * The interface language lives in a cookie read on the server (see Payload's
 * `getRequestLanguage`), and the RTL direction is stamped onto <html> by the
 * server layout. So changing it client-side is not enough: we write the cookie
 * and then `router.refresh()` to re-render the server tree with it.
 *
 * Registered under `admin.components.providers`, which mounts inside Payload's
 * own Locale and Translation providers — that is what makes both hooks below
 * resolve. It renders nothing of its own and just passes `children` through.
 */
export function AdminLanguageSync({ children }: { children?: ReactNode }) {
  const { config } = useConfig()
  const locale = useLocale()
  const { i18n } = useTranslation()
  const router = useRouter()

  // The last locale we wrote a cookie for. Without this guard a content locale
  // that has no matching interface translation would loop forever: we would set
  // the cookie, the server would reject the unknown language and fall back,
  // `i18n.language` would still differ from the locale, and we would try again
  // on the next render. One attempt per locale means an unsupported one simply
  // leaves the panel in its fallback language.
  const attemptedFor = useRef<string | null>(null)

  const contentLocale = locale?.code

  useEffect(() => {
    if (!contentLocale || contentLocale === i18n.language) return
    if (attemptedFor.current === contentLocale) return
    attemptedFor.current = contentLocale

    // Same cookie name the server reads: `<cookiePrefix>-lng`, defaulting to
    // `payload-lng`. `lax` matches how Payload writes it from the Account page.
    const name = `${config.cookiePrefix || 'payload'}-lng`
    document.cookie = `${name}=${encodeURIComponent(contentLocale)}; path=/; max-age=${ONE_YEAR_IN_SECONDS}; samesite=lax`

    router.refresh()
  }, [contentLocale, i18n.language, config.cookiePrefix, router])

  return <>{children}</>
}
