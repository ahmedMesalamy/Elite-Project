/**
 * Shared theme vocabulary for the storefront.
 *
 * The theme lives on <html> as two data attributes:
 *
 *   data-theme      "light" | "dark"            — what is painted right now.
 *   data-theme-pref "system" | "light" | "dark" — what the shopper picked.
 *
 * Styling keys off `data-theme` (see the `dark` variant in styles.css); the
 * toggle keys off `data-theme-pref` so it can show "System" as its own state
 * rather than collapsing it into whichever theme the OS happens to be on.
 * Both are written before the first paint by ThemeScript, which is what keeps
 * a dark-mode visitor from seeing a white flash on every page load.
 */

/** What actually gets painted. */
export type Theme = 'light' | 'dark'

/** What the shopper picked. `system` keeps following the OS as it changes. */
export type ThemePreference = 'system' | Theme

export const THEME_STORAGE_KEY = 'elite-theme'

/** Colour of the browser chrome on mobile — matches each theme's page background. */
export const THEME_COLORS: Record<Theme, string> = {
  light: '#ffffff',
  dark: '#0c0a09', // stone-950
}

/** Cycle order of the header toggle. */
const PREFERENCE_ORDER: ThemePreference[] = ['system', 'light', 'dark']

export function nextPreference(current: ThemePreference): ThemePreference {
  return PREFERENCE_ORDER[(PREFERENCE_ORDER.indexOf(current) + 1) % PREFERENCE_ORDER.length]
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark'
}

export function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function resolveTheme(preference: ThemePreference): Theme {
  return preference === 'system' ? systemTheme() : preference
}

/**
 * Reads the saved choice. Storage can throw (Safari private mode, cookies
 * blocked), and a broken localStorage shouldn't take the page down with it —
 * falling back to `system` just means following the OS.
 */
export function readStoredPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isThemePreference(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

export function storePreference(preference: ThemePreference): void {
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Not fatal — the choice simply won't survive the next page load.
  }
}

/** Paints a preference onto the document. Returns the theme it resolved to. */
export function applyTheme(preference: ThemePreference): Theme {
  const theme = resolveTheme(preference)
  const root = document.documentElement

  root.dataset.themePref = preference
  root.dataset.theme = theme
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLORS[theme])

  return theme
}
