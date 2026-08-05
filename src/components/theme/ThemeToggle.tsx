'use client'

import { useState } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

import { MoonIcon, SunIcon } from './icons'
import { type ThemePreference, nextPreference, systemTheme } from './theme'
import { useTheme } from './ThemeProvider'

/**
 * One compact button in the header that cycles System → Light → Dark.
 *
 * Which icon shows is decided by CSS from `data-theme` on <html>, not by React
 * state — all three are always rendered and the `theme-*` variants (see
 * styles.css) reveal one. Keeping it in CSS means the icon is correct in the
 * server's very first byte of HTML and stays correct the instant the attribute
 * changes, without React re-rendering anything to keep up.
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
    // Resolving here rather than at render is what keeps the server and the
    // first client render identical: only the browser knows what `system`
    // currently paints, and asking during render would mean a hydration
    // mismatch or a mode-flipping flash. By click time we are on the client.
    const next = nextPreference(preference, systemTheme())
    setPreference(next)
    setAnnouncement(dict.theme.announce(modeLabels[next]))
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={dict.theme.label}
      title={dict.theme.label}
      // `shrink-0` matters in the header row: without it the flex layout was
      // free to squash this button below its own icon when space ran short.
      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none md:h-8 md:w-8 dark:text-smoke dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:ring-stone-500"
    >
      {/* Two icons, never three. The `theme-*` variants now resolve `system`
          against the OS as well as reading an explicit choice, so exactly one
          of these shows at any width, in any state, with or without
          JavaScript — including on a first visit, where the old third icon
          used to appear and name a mode the shopper had not picked. */}
      <SunIcon className="hidden theme-light:block" />
      <MoonIcon className="hidden theme-dark:block" />
      <span className="sr-only" aria-live="polite">
        {announcement}
      </span>
    </button>
  )
}
