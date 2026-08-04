'use client'

import { createContext, useContext, useMemo, type ReactNode } from 'react'

import {
  type Dictionary,
  type Locale,
  LOCALE_DIR,
  getDictionary,
  withLocale,
} from '@/i18n'

type I18nValue = {
  locale: Locale
  dict: Dictionary
  dir: 'ltr' | 'rtl'
  /** Prefixes an app path with the active locale: `href('/cart')` -> `/ar/cart`. */
  href: (path?: string) => string
}

const I18nContext = createContext<I18nValue | null>(null)

/**
 * Makes the active locale available to Client Components.
 *
 * Server Components receive `lang` from the route params directly, but client
 * components are rendered below the params boundary — this carries it down.
 * Only the locale code crosses the network; the dictionary is looked up from a
 * statically imported module on both sides.
 */
export function I18nProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const value = useMemo<I18nValue>(
    () => ({
      locale,
      dict: getDictionary(locale),
      dir: LOCALE_DIR[locale],
      href: (path = '/') => withLocale(locale, path),
    }),
    [locale],
  )

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nValue {
  const value = useContext(I18nContext)
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>')
  return value
}
