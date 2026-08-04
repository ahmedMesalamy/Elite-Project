'use client'

import Link from 'next/link'

import { useI18n } from '@/components/i18n/I18nProvider'

import { useCart } from './CartProvider'

export function BagLink() {
  const { count, hydrated } = useCart()
  const { dict, href } = useI18n()

  return (
    <Link
      href={href('/cart')}
      className="text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
    >
      {dict.nav.bag}
      {hydrated && count > 0 ? ` (${count})` : ''}
    </Link>
  )
}
