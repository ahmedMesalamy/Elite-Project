'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'

import {
  type ThemePreference,
  THEME_COLORS,
  THEME_COOKIE,
  THEME_COOKIE_MAX_AGE,
  resolveTheme,
} from './theme'

type ThemeValue = {
  preference: ThemePreference
  setPreference: (preference: ThemePreference) => void
}

const ThemeContext = createContext<ThemeValue | null>(null)

/**
 * Holds the theme choice for the toggle.
 *
 * `initialPreference` comes from the cookie the server already read, so the
 * first client render matches the server exactly — no mount effect to sync
 * state, and nothing for React to reconcile.
 *
 * Changing the theme writes the cookie (so the next server render is right)
 * and updates <html data-theme> immediately (so this render is right). CSS does
 * the rest; nothing here needs to know whether "system" currently means light
 * or dark, with one exception noted below.
 */
export function ThemeProvider({
  initialPreference,
  children,
}: {
  initialPreference: ThemePreference
  children: ReactNode
}) {
  const [preference, setPreferenceState] = useState(initialPreference)

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next)
    document.documentElement.dataset.theme = next

    // `secure` only over HTTPS — setting it on plain http (localhost during
    // development) makes the browser drop the cookie silently.
    const secure = window.location.protocol === 'https:' ? '; secure' : ''
    document.cookie = `${THEME_COOKIE}=${next}; path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax${secure}`

    syncThemeColor(next)
  }, [])

  // The exception: `theme-color` is a meta tag, not a style, so no media query
  // updates it in place. The server emits a light/dark pair while on `system`,
  // which the browser resolves on its own — but once the shopper picks a side,
  // or the OS flips underneath `system`, this has to rewrite the tag by hand.
  useEffect(() => {
    if (preference !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => syncThemeColor('system')
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [preference])

  const value = useMemo<ThemeValue>(
    () => ({ preference, setPreference }),
    [preference, setPreference],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

/** Collapses the server's meta tags down to one matching the live theme. */
function syncThemeColor(preference: ThemePreference) {
  const content = THEME_COLORS[resolveTheme(preference)]
  const tags = document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')

  tags.forEach((tag, index) => {
    if (index === 0) {
      tag.removeAttribute('media')
      tag.content = content
    } else {
      // The server rendered a media-scoped pair; only one is needed now.
      tag.remove()
    }
  })
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext)
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>')
  return value
}
