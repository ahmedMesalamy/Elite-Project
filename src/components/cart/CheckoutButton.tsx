'use client'

import { useState } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

import { useCart } from './CartProvider'

export function CheckoutButton() {
  const { items } = useCart()
  const { dict, locale } = useI18n()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleCheckout() {
    setLoading(true)
    setError(null)
    try {
      const response = await fetch('/checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Send only the variant + quantity; the server looks up real prices.
        // `locale` drives Stripe's own UI language and the language of the
        // pages it redirects back to.
        body: JSON.stringify({
          locale,
          items: items.map((item) => ({
            productId: item.productId,
            size: item.size,
            color: item.color,
            quantity: item.quantity,
          })),
        }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error ?? dict.cart.checkoutFailed)
      window.location.href = data.url // hand off to Stripe's hosted checkout
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.cart.genericError)
      setLoading(false)
    }
  }

  return (
    <div className="mt-6">
      <button
        type="button"
        onClick={handleCheckout}
        disabled={loading || items.length === 0}
        className="w-full rounded-sm bg-stone-900 px-6 py-4 text-sm font-medium tracking-wide text-white uppercase transition enabled:hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:enabled:hover:bg-white"
      >
        {loading ? dict.cart.redirecting : dict.cart.checkout}
      </button>
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  )
}
