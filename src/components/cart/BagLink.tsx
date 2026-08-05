'use client'

import Link from 'next/link'

import { useI18n } from '@/components/i18n/I18nProvider'

import { useCart } from './CartProvider'

/** `className` replaces the default styling — the mobile menu renders this as a
 *  full-width row rather than an inline header link. */
export function BagLink({ className }: { className?: string } = {}) {
  const { count, hydrated } = useCart()
  const { dict, href } = useI18n()

  return (
    <Link
      href={href('/cart')}
      className={
        className ??
        'text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100'
      }
    >
      {dict.nav.bag}
      {hydrated && count > 0 ? ` (${count})` : ''}
    </Link>
  )
}
