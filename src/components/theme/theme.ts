/**
 * Shared theme vocabulary for the storefront.
 *
 * `<html data-theme>` carries the shopper's *preference* — "system", "light" or
 * "dark" — and the server renders it from a cookie. Nothing resolves "system"
 * into a concrete theme in JavaScript: the `dark` variant in styles.css treats
 * `[data-theme='system']` plus a `prefers-color-scheme: dark` media query as
 * dark, so the correct theme paints from CSS alone.
 *
 * That is why there is no blocking inline script here any more. The previous
 * approach kept the choice in localStorage, which the server cannot read, so a
 * script had to patch <html> before the first paint to avoid a white flash —
 * and React rightly warns that a <script> rendered inside a component never
 * executes on client navigations. A cookie is readable during SSR, so the
 * markup arrives correct, with no script, no flash, and no hydration
 * suppression. It also means the theme is right with JavaScript disabled.
 */

/** What actually gets painted. */
export type Theme = 'light' | 'dark'

/** What the shopper picked. `system` keeps following the OS as it changes. */
export type ThemePreference = 'system' | Theme

/**
 * Read on the server by the layout and written on the client by the toggle.
 * `SameSite=Lax` is enough — this is a display preference, not a credential,
 * and it needs to survive top-level navigations from outside the site.
 */
export const THEME_COOKIE = 'elite-theme'

export const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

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

/** Anything unrecognised (or absent) means "follow the OS". */
export function toThemePreference(value: unknown): ThemePreference {
  return isThemePreference(value) ? value : 'system'
}

/** Client-only: what `system` currently resolves to. */
export function systemTheme(): Theme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

/** Client-only: the theme a preference paints right now. */
export function resolveTheme(preference: ThemePreference): Theme {
  return preference === 'system' ? systemTheme() : preference
}
