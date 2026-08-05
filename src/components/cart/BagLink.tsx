'use client'

import Link from 'next/link'
import type { SVGProps } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'
import { NavIconLink } from '@/components/NavIconLink'

import { useCart } from './CartProvider'

/**
 * The bag, in the two shapes the header needs it.
 *
 * `icon` is the bar itself: a tote with the count drawn on it as a badge.
 * `text` is the row inside the phone menu, where the items are a list of names
 * and an icon among words would be the odd one out.
 */
export function BagLink({
  variant = 'icon',
  className,
}: {
  variant?: 'icon' | 'text'
  className?: string
} = {}) {
  const { count, hydrated } = useCart()
  const { dict, href } = useI18n()

  // Until localStorage has loaded there is no count to show — not "0", which
  // would be a claim about an empty bag we cannot yet make.
  const showCount = hydrated && count > 0

  if (variant === 'text') {
    return (
      <Link
        href={href('/cart')}
        className={
          className ??
          'text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100'
        }
      >
        {dict.nav.bag}
        {showCount ? ` (${count})` : ''}
      </Link>
    )
  }

  return (
    <NavIconLink
      href={href('/cart')}
      // The badge is `aria-hidden`, so the count has to reach a screen reader
      // through the name instead: "Bag (2 items)", not a bare "Bag".
      label={showCount ? dict.nav.bagCount(count) : dict.nav.bag}
      tooltip={dict.nav.bag}
      badge={showCount ? count : null}
      icon={<BagIcon />}
    />
  )
}

function BagIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M6 7h12l1 13H5L6 7Z" />
      <path d="M9 10V6a3 3 0 0 1 6 0v4" />
    </svg>
  )
}
