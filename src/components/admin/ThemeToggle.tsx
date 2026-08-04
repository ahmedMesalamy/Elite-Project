'use client'

import { useConfig, useTheme, useTranslation } from '@payloadcms/ui'

import { MonitorIcon, MoonIcon, SunIcon } from '@/components/theme/icons'

/**
 * Light / dark switch for the admin panel header.
 *
 * Payload already has the machinery for this — a `payload-theme` cookie, the
 * `data-theme` attribute on <html>, and a full dark palette — but the only way
 * to reach it is Account → Admin Theme, several clicks deep. This surfaces the
 * same three states in the header so staff can flip theme from wherever they
 * are, and it drives Payload's own `useTheme` rather than a parallel mechanism,
 * so the account screen and this button always agree.
 *
 * Registered under `admin.components.actions` in payload.config.ts.
 */

type AdminTheme = 'auto' | 'dark' | 'light'

const NEXT: Record<AdminTheme, AdminTheme> = { auto: 'light', light: 'dark', dark: 'auto' }

export function AdminThemeToggle() {
  const { config } = useConfig()
  const { autoMode, setTheme, theme } = useTheme()
  const { t } = useTranslation()

  // `admin.theme` can pin the panel to a single theme, in which case Payload
  // ignores the cookie and this would be a button that does nothing.
  if (config.admin.theme !== 'all') return null

  // `autoMode` is undefined for the first render (Payload resolves it in an
  // effect, since only the browser knows the cookie), which reads as "not auto"
  // — the icon settles a frame later.
  const current: AdminTheme = autoMode ? 'auto' : theme
  const next = NEXT[current]

  const labels: Record<AdminTheme, string> = {
    auto: t('general:automatic'),
    light: t('general:light'),
    dark: t('general:dark'),
  }

  const Icon = current === 'auto' ? MonitorIcon : current === 'dark' ? MoonIcon : SunIcon

  return (
    <button
      type="button"
      className="theme-toggle"
      // Payload types `setTheme` as light/dark only, but its provider also
      // accepts 'auto' — that is the branch that clears the cookie and hands
      // the decision back to the OS.
      onClick={() => (setTheme as (theme: AdminTheme) => void)(next)}
      aria-label={`${t('general:adminTheme')}: ${labels[current]}`}
      title={`${t('general:adminTheme')}: ${labels[current]}`}
    >
      <Icon width={18} height={18} />
    </button>
  )
}
