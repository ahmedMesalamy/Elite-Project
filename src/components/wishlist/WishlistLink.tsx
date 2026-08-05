'use client'

import Link from 'next/link'

import { useI18n } from '@/components/i18n/I18nProvider'

import { useWishlist } from './WishlistProvider'

/** Header link to the saved items, with a count once storage has loaded. */
export function WishlistLink() {
  const { count, hydrated } = useWishlist()
  const { dict, href } = useI18n()

  return (
    <Link
      href={href('/wishlist')}
      className="text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
    >
      {dict.wishlist.nav}
      {hydrated && count > 0 ? ` (${count})` : ''}
    </Link>
  )
}
