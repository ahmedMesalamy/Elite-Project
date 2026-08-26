'use client'

import Link from 'next/link'
import { useEffect } from 'react'

import { useCart } from '@/components/cart/CartProvider'
import { useI18n } from '@/components/i18n/I18nProvider'

/**
 * The confirmation itself.
 *
 * A Client Component for one reason: emptying the bag, which lives in
 * `localStorage` and so can only be reached from the browser. Everything it
 * renders is decided on the server and handed down as props.
 */
export function OrderConfirmed({
  orderId,
  canViewOrder,
}: {
  orderId: string | null
  canViewOrder: boolean
}) {
  const { clear } = useCart()
  const { dict, href } = useI18n()

  // The checkout empties the bag before navigating here, and Stripe's redirect
  // arrives with it still full — so this is the backstop for the second route
  // and a no-op for the first. `clear` is a stable callback from CartProvider,
  // so listing it is honest and still runs this exactly once.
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

      {/* The number is what a shopper quotes back on the phone, so it gets its
          own line rather than being folded into the paragraph above. Absent on
          the Stripe route, which redirects with a session id instead. */}
      {orderId && (
        <p className="mt-6 text-sm text-stone-900 dark:text-stone-100">
          <span data-bidi="isolate">{dict.orderConfirmed.orderNumber(orderId)}</span>
        </p>
      )}

      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3">
        <Link
          href={href()}
          className="inline-block rounded-control btn-primary px-6 py-3 text-sm font-medium tracking-wide uppercase"
        >
          {dict.common.continueShopping}
        </Link>
        {orderId && canViewOrder && (
          <Link
            href={href(`/account/orders/${orderId}`)}
            className="text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
          >
            {dict.orderConfirmed.viewOrder}
          </Link>
        )}
      </div>
    </div>
  )
}
