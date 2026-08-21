'use client'

import { useEffect, useState } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'
import { type BannerLook, POPUP_DELAY_MS, POPUP_STAGGER_MS } from '@/lib/promotions'

import { ACCENTS, BannerIcon, type BannerKind } from './banner-style'

/**
 * The `popup` banner style: an offer that slides into the corner a beat after
 * the page settles, and stays gone once dismissed.
 *
 * A toast rather than a modal on purpose. A backdrop that blocks the shop until
 * the shopper closes it converts worse than the offer it is advertising, and on
 * a phone it lands on top of the product they came to look at. This one is
 * `pointer-events-none` everywhere except the card itself, so a shopper who
 * ignores it can carry on clicking straight through.
 */

const STORAGE_KEY = 'elite-store-promo-dismissed'

/**
 * A short, stable id for one offer as it is currently worded.
 *
 * Dismissal is remembered against this rather than against "the free item
 * offer", so raising a threshold or rewriting the copy counts as a new offer
 * and is shown again — which is the point of changing it. The wording is
 * hashed rather than stored whole to keep localStorage from accumulating
 * paragraphs of marketing copy.
 */
const fingerprint = (kind: BannerKind, message: string): string => {
  let hash = 0
  for (let index = 0; index < message.length; index += 1) {
    // Classic 31-multiplier string hash, folded to a 32-bit int by `| 0`.
    // Collisions only ever cost a toast that stays dismissed a shop edit too
    // long, so this does not need to be cryptographic.
    hash = (hash * 31 + message.charCodeAt(index)) | 0
  }
  return `${kind}:${hash.toString(36)}`
}

const readDismissed = (): string[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed: unknown = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : []
  } catch {
    // Corrupted storage, or a browser refusing it in private mode. Showing the
    // offer again is a better failure than a crash on every page load.
    return []
  }
}

export type ToastOffer = {
  key: string
  kind: BannerKind
  message: string
  look: BannerLook
}

export function PromoToasts({ offers }: { offers: ToastOffer[] }) {
  if (offers.length === 0) return null

  return (
    // The stack takes no clicks; each card below opts itself back in. Without
    // that, an invisible full-width strip would sit across the bottom of every
    // page swallowing taps on whatever is under it.
    <div
      className="pointer-events-none fixed inset-x-4 bottom-4 z-50 flex flex-col gap-3 sm:inset-x-auto sm:end-4 sm:w-full sm:max-w-sm"
      // Announced politely: the shopper did not ask for this, so it should
      // wait for a gap rather than interrupt whatever is being read out.
      role="status"
      aria-live="polite"
    >
      {offers.map((offer, index) => (
        <PromoToast
          key={offer.key}
          offer={offer}
          delay={POPUP_DELAY_MS + index * POPUP_STAGGER_MS}
        />
      ))}
    </div>
  )
}

function PromoToast({ offer, delay }: { offer: ToastOffer; delay: number }) {
  const { dict } = useI18n()
  const accent = ACCENTS[offer.look.accent]
  const id = fingerprint(offer.kind, offer.message)
  // Starts hidden on both sides of hydration: the server cannot read
  // localStorage, so anything else would mismatch on the first paint.
  const [shown, setShown] = useState(false)

  useEffect(() => {
    if (readDismissed().includes(id)) return
    const timer = setTimeout(() => setShown(true), delay)
    return () => clearTimeout(timer)
  }, [id, delay])

  if (!shown) return null

  const dismiss = () => {
    setShown(false)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set([...readDismissed(), id])]))
    } catch {
      // Storage unavailable — the toast still closes for this page view, it
      // just comes back on the next one. Better than refusing to close.
    }
  }

  return (
    <div
      className={`promo-toast pointer-events-auto flex items-start gap-3 rounded-card border p-4 shadow-xl ring-1 ring-black/5 backdrop-blur-sm dark:ring-white/10 ${accent.raised} ${accent.border}`}
    >
      {/* Filled rather than tinted. `bg-current/10` on an already-tinted card
          is a circle you have to look for, and the icon is the only thing
          carrying the accent at a glance — everything else on the card is
          type. This is the one saturated element, so it anchors the toast. */}
      <span
        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-sm ${accent.solid}`}
      >
        <BannerIcon kind={offer.kind} className="h-4.5 w-4.5 shrink-0" />
      </span>
      <p className="min-w-0 flex-1 text-sm leading-relaxed font-medium wrap-break-word">
        {offer.message}
      </p>
      <button
        type="button"
        onClick={dismiss}
        aria-label={dict.offers.dismiss}
        // A 44px target on a control that closes something: it is the one part
        // of this the shopper actively wants to hit, and missing it on a phone
        // means being stuck with the toast.
        className="-m-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-current/60 transition-colors hover:bg-current/10 hover:text-current focus-visible:ring-2 focus-visible:ring-current/40 focus-visible:outline-none sm:-me-1"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={1.75}
          strokeLinecap="round"
          aria-hidden="true"
          className="h-4 w-4"
        >
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  )
}
