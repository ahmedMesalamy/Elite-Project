'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'

import { CheckoutButton } from '@/components/cart/CheckoutButton'
import { useCart } from '@/components/cart/CartProvider'
import { useI18n } from '@/components/i18n/I18nProvider'
import { colorLabel } from '@/lib/colors'
import { formatPrice } from '@/lib/format'
import { toMediaSrc } from '@/lib/media'
import { amountToFreeShipping, shippingFor } from '@/lib/shipping'

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, hydrated, reconcile } = useCart()
  const { dict, locale, href } = useI18n()
  const [changes, setChanges] = useState<string[]>([])

  // Check the bag against the database once, when the page opens. Doing it here
  // rather than in the provider keeps the fetch off every page of the site, and
  // the cart page is the one place the numbers are actually read.
  const checked = useRef(false)
  useEffect(() => {
    if (!hydrated || checked.current || items.length === 0) return
    checked.current = true

    const controller = new AbortController()
    fetch('/cart-revalidate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        locale,
        lines: items.map((item) => ({
          lineId: item.lineId,
          productId: item.productId,
          size: item.size,
          color: item.color,
        })),
      }),
    })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error('failed'))))
      .then((data: { lines?: Parameters<typeof reconcile>[0] }) => {
        const result = reconcile(data.lines ?? [])
        const describe = (line: { size: string; color: string }) =>
          `${line.size.toUpperCase()} / ${colorLabel(line.color, locale)}`
        setChanges([
          ...result.removed.map((line) => dict.cart.lineRemoved(line.title, describe(line))),
          ...result.repriced.map((line) =>
            dict.cart.linePriceChanged(
              line.title,
              describe(line),
              formatPrice(line.from, locale),
              formatPrice(line.to, locale),
            ),
          ),
          ...result.reduced.map((line) =>
            dict.cart.lineReduced(line.title, describe(line), line.available),
          ),
        ])
      })
      .catch(() => {
        // Offline or a server hiccup: keep showing the stored bag. Checkout
        // re-prices server-side regardless, so nothing can be mispriced.
      })

    return () => controller.abort()
  }, [hydrated, items, locale, reconcile, dict])

  // The same rule the checkout charges, so the summary here and the Stripe page
  // cannot disagree — see src/lib/shipping.ts.
  const shipping = shippingFor(subtotal)
  const remainingForFree = amountToFreeShipping(subtotal)

  // Until localStorage has loaded, we don't know what's in the bag.
  if (!hydrated) {
    return (
      <p className="py-24 text-center text-stone-400 dark:text-antique">{dict.cart.loadingBag}</p>
    )
  }

  if (items.length === 0) {
    return (
      <div className="py-24 text-center">
        <h1 className="font-serif text-3xl text-stone-900 dark:text-stone-50">
          {dict.cart.emptyHeading}
        </h1>
        <p className="mt-3 text-stone-500 dark:text-antique">{dict.cart.emptyBody}</p>
        <Link
          href={href()}
          className="mt-8 inline-block rounded-sm bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
        >
          {dict.common.continueShopping}
        </Link>
      </div>
    )
  }

  return (
    <div>
      <h1 className="font-serif text-2xl text-stone-900 sm:text-3xl md:text-4xl dark:text-stone-50">
        {dict.cart.heading}
      </h1>

      {changes.length > 0 && (
        <div className="mt-6 rounded-sm border border-amber-300 bg-amber-50 px-4 py-3 dark:border-amber-500/40 dark:bg-amber-500/10">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
            {dict.cart.bagUpdated}
          </p>
          <ul className="mt-1 space-y-0.5 text-sm text-amber-700 dark:text-amber-400">
            {changes.map((change) => (
              <li key={change}>{change}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-8 gap-12 sm:mt-10 lg:grid lg:grid-cols-[1fr_20rem]">
        {/* Line items */}
        <ul className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-stone-800 dark:border-stone-800">
          {items.map((item) => (
            <li key={item.lineId} className="flex gap-3 py-6 sm:gap-4">
              <Link
                href={href(`/products/${item.slug}`)}
                className="relative aspect-4/5 w-20 shrink-0 overflow-hidden rounded-sm bg-stone-100 sm:w-24 dark:bg-stone-900"
              >
                {item.image && (
                  <Image
                    // Bags saved before media URLs were normalised still hold
                    // absolute ones, so re-normalise on the way out.
                    src={toMediaSrc(item.image.url)}
                    alt={item.image.alt}
                    fill
                    sizes="(min-width: 640px) 96px, 80px"
                    className="object-cover"
                  />
                )}
              </Link>

              {/* `min-w-0` is what allows a long product title to wrap here
                  rather than pushing the price off the side of the phone. */}
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <Link
                    href={href(`/products/${item.slug}`)}
                    className="min-w-0 font-medium wrap-break-word text-stone-900 dark:text-stone-100"
                  >
                    {item.title}
                  </Link>
                  <p className="shrink-0 text-stone-900 dark:text-stone-100">
                    {formatPrice(item.price * item.quantity, locale)}
                  </p>
                </div>
                <p className="mt-1 text-sm text-stone-500 dark:text-antique">
                  <span className="uppercase">{item.size}</span> ·{' '}
                  <span className="capitalize">{colorLabel(item.color, locale)}</span>
                </p>

                <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-4">
                  {/* The −/quantity/+ trio reads left-to-right in every language;
                      isolating it keeps "−" on the decrement side under RTL. */}
                  <div
                    data-bidi="isolate"
                    className="flex items-center rounded-sm border border-stone-300 dark:border-stone-500"
                  >
                    <button
                      type="button"
                      aria-label={dict.cart.decrease}
                      onClick={() => updateQuantity(item.lineId, item.quantity - 1)}
                      className="flex h-10 w-10 items-center justify-center text-stone-600 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center text-sm">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={dict.cart.increase}
                      disabled={item.quantity >= item.maxStock}
                      onClick={() => updateQuantity(item.lineId, item.quantity + 1)}
                      className="flex h-10 w-10 items-center justify-center text-stone-600 hover:text-stone-900 disabled:cursor-not-allowed disabled:text-stone-300 dark:text-antique dark:hover:text-stone-100 dark:disabled:text-stone-600"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.lineId)}
                    className="inline-flex min-h-11 items-center text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 sm:min-h-0 dark:text-antique dark:hover:text-stone-100"
                  >
                    {dict.cart.remove}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Summary */}
        <aside className="mt-8 h-fit rounded-sm border border-stone-200 p-4 sm:mt-10 sm:p-6 lg:mt-0 dark:border-stone-800">
          <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-antique">
            {dict.cart.summary}
          </h2>
          <div className="mt-4 flex justify-between text-sm">
            <span className="text-stone-600 dark:text-antique">{dict.cart.subtotal}</span>
            <span className="text-stone-900 dark:text-stone-100">
              {formatPrice(subtotal, locale)}
            </span>
          </div>
          <div className="mt-2 flex justify-between text-sm">
            <span className="text-stone-600 dark:text-antique">{dict.cart.shipping}</span>
            <span className="text-stone-900 dark:text-stone-100">
              {shipping === 0 ? dict.cart.free : formatPrice(shipping, locale)}
            </span>
          </div>
          <p className="mt-2 text-xs text-stone-500 dark:text-antique">
            {remainingForFree > 0
              ? dict.cart.freeShippingProgress(formatPrice(remainingForFree, locale))
              : dict.cart.freeShippingReached}
          </p>
          <div className="mt-4 flex justify-between border-t border-stone-200 pt-4 font-medium dark:border-stone-800">
            <span>{dict.cart.total}</span>
            <span>{formatPrice(subtotal + shipping, locale)}</span>
          </div>

          <CheckoutButton />
          <Link
            href={href()}
            className="mt-4 block text-center text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
          >
            {dict.common.continueShopping}
          </Link>
        </aside>
      </div>
    </div>
  )
}
