'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

import { LOCALE_SHORT, otherLocale, switchLocalePath } from '@/i18n'

import { useI18n } from './I18nProvider'

/**
 * One control naming the language a click leads to — "ع" while reading
 * English, "EN" while reading Arabic.
 *
 * It replaced a pair of links showing both languages with the active one
 * emphasised, which spent the width of two words restating something the page
 * was already saying in every other word on it.
 *
 * Still a real <Link>, not a button: the switch works with no client JavaScript
 * and both languages stay crawlable. The current path and query survive it, so
 * a shopper reading filtered results keeps the filters.
 */
export function LanguageSwitcher() {
  const { locale, dict } = useI18n()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const target = otherLocale(locale)
  const path = switchLocalePath(pathname, target)
  const query = searchParams.toString()

  return (
    <Link
      href={query ? `${path}?${query}` : path}
      hrefLang={target}
      // `lang` so a screen reader pronounces "ع" as an Arabic letter rather
      // than through the surrounding language's phonetics. It was conditional
      // while this label was Latin, where marking the characters up as Arabic
      // would have been a lie about what they are.
      lang={target}
      // The label alone names a language, not an action.
      aria-label={dict.nav.switchTo(dict.nav.languages[target])}
      className="inline-flex min-h-11 items-center rounded-control px-2 text-sm font-medium text-stone-600 transition-colors hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none md:min-h-0 md:py-1 dark:text-smoke dark:hover:text-stone-100 dark:focus-visible:ring-stone-500"
    >
      {LOCALE_SHORT[target]}
    </Link>
  )
}
