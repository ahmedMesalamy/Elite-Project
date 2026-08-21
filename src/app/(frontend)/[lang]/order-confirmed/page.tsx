'use client'

import Link from 'next/link'
import { useEffect } from 'react'

import { useCart } from '@/components/cart/CartProvider'
import { useI18n } from '@/components/i18n/I18nProvider'

export default function OrderConfirmedPage() {
  const { clear } = useCart()
  const { dict, href } = useI18n()

  // Payment succeeded (we only land here after Stripe redirects), so empty the
  // local bag. `clear` is a stable callback from CartProvider, so listing it is
  // honest and still runs this exactly once.
  useEffect(() => {
    clear()
  }, [clear])

  return (
    <div className="py-24 text-center">
      <p className="text-xs tracking-[0.2em] text-stone-500 uppercase dark:text-smoke">
        {dict.orderConfirmed.eyebrow}
      </p>
      <h1 className="mt-3 font-serif text-4xl text-stone-900 dark:text-stone-50">
        {dict.orderConfirmed.heading}
      </h1>
      <p className="mx-auto mt-4 max-w-md text-stone-600 dark:text-stone-300">
        {dict.orderConfirmed.body}
      </p>
      <Link
        href={href()}
        className="mt-8 inline-block rounded-control bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
      >
        {dict.common.continueShopping}
      </Link>
    </div>
  )
}
