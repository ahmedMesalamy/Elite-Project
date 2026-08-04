'use client'

import Image from 'next/image'
import Link from 'next/link'

import { CheckoutButton } from '@/components/cart/CheckoutButton'
import { useCart } from '@/components/cart/CartProvider'
import { useI18n } from '@/components/i18n/I18nProvider'
import { colorLabel } from '@/lib/colors'
import { formatPrice } from '@/lib/format'
import { toMediaSrc } from '@/lib/media'

export default function CartPage() {
  const { items, subtotal, updateQuantity, removeItem, hydrated } = useCart()
  const { dict, locale, href } = useI18n()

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
      <h1 className="font-serif text-3xl text-stone-900 sm:text-4xl dark:text-stone-50">
        {dict.cart.heading}
      </h1>

      <div className="mt-10 gap-12 lg:grid lg:grid-cols-[1fr_20rem]">
        {/* Line items */}
        <ul className="divide-y divide-stone-200 border-y border-stone-200 dark:divide-stone-800 dark:border-stone-800">
          {items.map((item) => (
            <li key={item.lineId} className="flex gap-4 py-6">
              <Link
                href={href(`/products/${item.slug}`)}
                className="relative aspect-4/5 w-24 shrink-0 overflow-hidden rounded-sm bg-stone-100 dark:bg-stone-900"
              >
                {item.image && (
                  <Image
                    // Bags saved before media URLs were normalised still hold
                    // absolute ones, so re-normalise on the way out.
                    src={toMediaSrc(item.image.url)}
                    alt={item.image.alt}
                    fill
                    sizes="96px"
                    className="object-cover"
                  />
                )}
              </Link>

              <div className="flex flex-1 flex-col">
                <div className="flex justify-between gap-3">
                  <Link
                    href={href(`/products/${item.slug}`)}
                    className="font-medium text-stone-900 dark:text-stone-100"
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

                <div className="mt-auto flex items-center justify-between pt-4">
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
                      className="px-3 py-1.5 text-stone-600 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
                    >
                      −
                    </button>
                    <span className="min-w-8 text-center text-sm">{item.quantity}</span>
                    <button
                      type="button"
                      aria-label={dict.cart.increase}
                      disabled={item.quantity >= item.maxStock}
                      onClick={() => updateQuantity(item.lineId, item.quantity + 1)}
                      className="px-3 py-1.5 text-stone-600 hover:text-stone-900 disabled:cursor-not-allowed disabled:text-stone-300 dark:text-antique dark:hover:text-stone-100 dark:disabled:text-stone-600"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.lineId)}
                    className="text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
                  >
                    {dict.cart.remove}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>

        {/* Summary */}
        <aside className="mt-10 h-fit rounded-sm border border-stone-200 p-6 lg:mt-0 dark:border-stone-800">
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
            <span className="text-stone-500 dark:text-antique">{dict.cart.shippingAtCheckout}</span>
          </div>
          <div className="mt-4 flex justify-between border-t border-stone-200 pt-4 font-medium dark:border-stone-800">
            <span>{dict.cart.total}</span>
            <span>{formatPrice(subtotal, locale)}</span>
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
