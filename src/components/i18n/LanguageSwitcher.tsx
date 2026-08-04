'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'

import { LOCALES, LOCALE_LABELS, switchLocalePath } from '@/i18n'

import { useI18n } from './I18nProvider'

/**
 * EN / العربية toggle. Renders real <Link>s (not a JS-only button) so the
 * switch works without client JavaScript and search engines can follow both.
 * The current path and query string are preserved across the switch.
 */
export function LanguageSwitcher() {
  const { locale, dict } = useI18n()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const query = searchParams.toString()

  return (
    <div className="flex items-center gap-1.5 text-sm" role="group" aria-label={dict.nav.language}>
      {LOCALES.map((target, index) => {
        const active = target === locale
        const path = switchLocalePath(pathname, target)
        return (
          <span key={target} className="flex items-center gap-1.5">
            {index > 0 && (
              <span aria-hidden className="text-stone-300 dark:text-antique">
                /
              </span>
            )}
            <Link
              href={query ? `${path}?${query}` : path}
              hrefLang={target}
              aria-current={active ? 'true' : undefined}
              className={
                active
                  ? 'font-medium text-stone-900 dark:text-stone-100'
                  : 'text-stone-500 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100'
              }
            >
              {LOCALE_LABELS[target]}
            </Link>
          </span>
        )
      })}
    </div>
  )
}
