'use client'

import type { SVGProps } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

import { useWishlist } from './WishlistProvider'

/**
 * The heart that saves a product for later.
 *
 * Renders as a real toggle: `aria-pressed` carries the state, so a screen
 * reader announces "saved"/"not saved" rather than leaving the meaning to a
 * filled-versus-outlined icon nobody can hear. Until localStorage has loaded it
 * renders in the unsaved state — the alternative is an empty gap that shifts
 * the layout a moment later.
 */
export function WishlistButton({
  productId,
  className = '',
}: {
  productId: number
  className?: string
}) {
  const { has, toggle, hydrated } = useWishlist()
  const { dict } = useI18n()

  const saved = hydrated && has(productId)
  const label = saved ? dict.wishlist.remove : dict.wishlist.add

  return (
    <button
      type="button"
      onClick={() => toggle(productId)}
      aria-pressed={saved}
      aria-label={label}
      title={label}
      // Full 44px on touch, tightening to the original 36 from `sm` where a
      // cursor makes the extra ring of padding needless weight on the card.
      className={`inline-flex h-11 w-11 items-center justify-center rounded-full transition-colors focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none sm:h-9 sm:w-9 dark:focus-visible:ring-stone-500 ${
        saved
          ? 'text-red-600 dark:text-red-400'
          : 'text-stone-500 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100'
      } ${className}`}
    >
      <HeartIcon filled={saved} />
    </button>
  )
}

function HeartIcon({ filled, ...props }: { filled: boolean } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.8 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
    </svg>
  )
}
