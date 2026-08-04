'use client'

import { useState } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

import { MonitorIcon, MoonIcon, SunIcon } from './icons'
import { type ThemePreference, nextPreference } from './theme'
import { useTheme } from './useTheme'

/**
 * One compact button in the header that cycles System → Light → Dark.
 *
 * Which icon shows is decided by CSS from `data-theme-pref` on <html>, not by
 * React state — all three are always rendered, and the `theme-*` variants (see
 * styles.css) reveal one. That matters because the choice lives in localStorage,
 * which the server cannot read: a state-driven icon would be server-rendered as
 * the default and visibly correct itself a moment after hydration. ThemeScript
 * sets the attribute before the first paint, so the icon is right immediately
 * and React never has to reconcile it.
 */
export function ThemeToggle() {
  const { preference, setPreference } = useTheme()
  const { dict } = useI18n()

  // Empty until the shopper actually presses the button — an aria-live region
  // that arrives pre-filled would be announced on page load for no reason.
  const [announcement, setAnnouncement] = useState('')

  const modeLabels: Record<ThemePreference, string> = {
    system: dict.theme.system,
    light: dict.theme.light,
    dark: dict.theme.dark,
  }

  function handleClick() {
    const next = nextPreference(preference)
    setPreference(next)
    setAnnouncement(dict.theme.announce(modeLabels[next]))
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={dict.theme.label}
      title={dict.theme.label}
      className="inline-flex h-8 w-8 items-center justify-center rounded-full text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none dark:text-antique dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:ring-stone-500"
    >
      {/* System is the default, so it shows unless a theme was explicitly picked
          — which also covers the no-JavaScript case, where neither attribute is
          ever written. */}
      <MonitorIcon className="theme-light:hidden theme-dark:hidden" />
      <SunIcon className="hidden theme-light:block" />
      <MoonIcon className="hidden theme-dark:block" />
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </button>
  )
}
