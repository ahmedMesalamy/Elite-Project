'use client'

import { useSyncExternalStore } from 'react'

import {
  type Theme,
  type ThemePreference,
  THEME_STORAGE_KEY,
  applyTheme,
  readStoredPreference,
  resolveTheme,
  storePreference,
} from './theme'

/**
 * The theme as an external store, read through `useSyncExternalStore`.
 *
 * It is genuinely external: the source of truth is localStorage plus the OS
 * setting, and ThemeScript has already written both onto <html> before React
 * exists. Modelling it as component state instead would mean seeding that state
 * from an effect on mount — a cascading render, and one React (and this repo's
 * lint) rightly pushes back on. `getServerSnapshot` covers the other half:
 * the server can't read a visitor's localStorage, so it renders the documented
 * default and the client corrects it during hydration without a flash, because
 * what is *painted* comes from the attribute, not from this value.
 */

type Listener = () => void

const listeners = new Set<Listener>()

let darkMedia: MediaQueryList | null = null

function getDarkMedia(): MediaQueryList {
  darkMedia ??= window.matchMedia('(prefers-color-scheme: dark)')
  return darkMedia
}

function emit() {
  for (const listener of listeners) listener()
}

/** Another tab changed the theme — adopt it here too. */
function handleStorage(event: StorageEvent) {
  if (event.key !== THEME_STORAGE_KEY) return
  applyTheme(readStoredPreference())
  emit()
}

/** The OS flipped, e.g. at sunset. Only relevant while following it. */
function handleSystemChange() {
  if (readStoredPreference() !== 'system') return
  applyTheme('system')
  emit()
}

function subscribe(listener: Listener): () => void {
  listeners.add(listener)
  if (listeners.size === 1) {
    window.addEventListener('storage', handleStorage)
    getDarkMedia().addEventListener('change', handleSystemChange)
  }

  return () => {
    listeners.delete(listener)
    if (listeners.size === 0) {
      window.removeEventListener('storage', handleStorage)
      getDarkMedia().removeEventListener('change', handleSystemChange)
    }
  }
}

// Both snapshots return primitives, so `useSyncExternalStore` can compare them
// by value and doesn't need a cached object identity.
const getPreference = (): ThemePreference => readStoredPreference()
const getServerPreference = (): ThemePreference => 'system'
const getResolved = (): Theme => resolveTheme(readStoredPreference())
const getServerResolved = (): Theme => 'light'

export function setPreference(preference: ThemePreference): void {
  storePreference(preference)
  applyTheme(preference)
  emit()
}

export function useTheme(): {
  /** The shopper's choice, including `system`. */
  preference: ThemePreference
  /** The theme `preference` currently resolves to. */
  resolvedTheme: Theme
  setPreference: (preference: ThemePreference) => void
} {
  const preference = useSyncExternalStore(subscribe, getPreference, getServerPreference)
  const resolvedTheme = useSyncExternalStore(subscribe, getResolved, getServerResolved)

  return { preference, resolvedTheme, setPreference }
}
