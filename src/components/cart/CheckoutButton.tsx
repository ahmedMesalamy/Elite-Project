'use client'

import Link from 'next/link'

import { useI18n } from '@/components/i18n/I18nProvider'

import { useCart } from './CartProvider'

/**
 * The way out of the bag.
 *
 * It used to POST the bag straight to `/checkout-session` and hand the shopper
 * to Stripe's hosted page. With card payments switched off there is no hosted
 * page to hand them to, so this is now a plain link to `/checkout`, where they
 * leave a delivery address and the shop calls them to confirm.
 *
 * A link rather than a button doing `router.push`: the destination is a real
 * page, so it should be middle-clickable, openable in a new tab, and visible in
 * the status bar like any other. All the stock-checking and error handling that
 * used to live here moved to the form on that page, next to the fields whose
 * mistakes it reports.
 */
export function CheckoutButton() {
  const { items } = useCart()
  const { dict, href } = useI18n()

  // The bag page renders its empty state instead of this, so an empty bag
  // should be unreachable — but a link cannot be `disabled`, and a checkout
  // page reached with nothing in the bag is a dead end rather than an error.
  if (items.length === 0) return null

  return (
    <Link
      href={href('/checkout')}
      className="mt-6 block w-full rounded-control btn-primary px-6 py-4 text-center text-sm font-medium tracking-wide uppercase"
    >
      {dict.cart.checkout}
    </Link>
  )
}
