'use client'

import Link from 'next/link'

import { useI18n } from '@/components/i18n/I18nProvider'
import { NavIconLink } from '@/components/NavIconLink'

import { HeartIcon } from './HeartIcon'
import { useWishlist } from './WishlistProvider'

/**
 * The saved list, in the two shapes the header needs it — the same split as
 * BagLink. `icon` is the heart in the bar, matching the heart you press on a
 * product; `text` is the named row inside the phone menu.
 */
export function WishlistLink({
  variant = 'icon',
  className,
}: {
  variant?: 'icon' | 'text'
  className?: string
} = {}) {
  const { count, hydrated } = useWishlist()
  const { dict, href } = useI18n()

  // Nothing until storage has loaded — "0 saved" is a claim we cannot yet make.
  const showCount = hydrated && count > 0

  if (variant === 'text') {
    return (
      <Link
        href={href('/wishlist')}
        className={
          className ??
          'text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100'
        }
      >
        {dict.wishlist.nav}
        {showCount ? ` (${count})` : ''}
      </Link>
    )
  }

  return (
    <NavIconLink
      href={href('/wishlist')}
      label={showCount ? dict.wishlist.navCount(count) : dict.wishlist.nav}
      tooltip={dict.wishlist.nav}
      badge={showCount ? count : null}
      icon={<HeartIcon />}
    />
  )
}
