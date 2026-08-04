import type { Locale } from './config'
import { ar } from './dictionaries/ar'
import { type Dictionary, en } from './dictionaries/en'

const DICTIONARIES: Record<Locale, Dictionary> = { en, ar }

/**
 * The translation table for a locale.
 *
 * Both dictionaries are plain modules (no dynamic import), so this is a
 * synchronous lookup that works identically in Server and Client Components.
 */
export function getDictionary(locale: Locale): Dictionary {
  return DICTIONARIES[locale]
}

export type { Dictionary }
export * from './config'
