import { THEME_COLORS, THEME_STORAGE_KEY } from './theme'

/**
 * The theme has to be on <html> before the browser paints anything, otherwise a
 * shopper on dark mode gets a full white page for one frame on every load. That
 * rules out doing it in an effect — React hasn't hydrated yet at that point — so
 * this runs as a blocking inline script in <head>.
 *
 * It is deliberately a hand-written string rather than a call into theme.ts:
 * the logic must execute before any bundle is fetched, so it cannot import.
 * The trade-off is that this duplicates `applyTheme` — keep the two in step.
 */
const SCRIPT = `
(function () {
  try {
    var pref = localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)})
    if (pref !== 'light' && pref !== 'dark') pref = 'system'
    var theme =
      pref === 'system'
        ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
        : pref
    var root = document.documentElement
    root.dataset.themePref = pref
    root.dataset.theme = theme
    var meta = document.querySelector('meta[name="theme-color"]')
    if (meta) {
      meta.setAttribute(
        'content',
        theme === 'dark' ? ${JSON.stringify(THEME_COLORS.dark)} : ${JSON.stringify(THEME_COLORS.light)},
      )
    }
  } catch (e) {
    /* Private browsing can make localStorage throw; the light default stands. */
  }
})()
`

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
}
