'use client'

import { useState } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'
import { colorLabel } from '@/lib/colors'

import { useCart } from './CartProvider'

/** A bag line the server refused, as returned by /checkout-session. */
type RejectedLine = {
  lineId: string
  title: string
  size: string
  color: string
  available?: number
}

export function CheckoutButton() {
  const { items, updateQuantity, removeItem } = useCart()
  const { dict, locale } = useI18n()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [changes, setChanges] = useState<string[]>([])

  async function handleCheckout() {
    setLoading(true)
    setError(null)
    setChanges([])
    try {
      const response = await fetch('/checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Send only the variant + quantity; the server looks up real prices.
        // `locale` drives Stripe's own UI language and the language of the
        // pages it redirects back to. `title` is carried only so the server can
        // name a product that has since been deleted.
        body: JSON.stringify({
          locale,
          items: items.map((item) => ({
            lineId: item.lineId,
            productId: item.productId,
            title: item.title,
            size: item.size,
            color: item.color,
            quantity: item.quantity,
          })),
        }),
      })
      const data = await response.json()

      // 409 means the bag no longer matches stock. Correct it here rather than
      // charging for a quietly smaller order, and say exactly what changed.
      if (response.status === 409) {
        const unavailable: RejectedLine[] = data.unavailable ?? []
        const reduced: RejectedLine[] = data.reduced ?? []

        const describe = (line: RejectedLine) =>
          [line.size?.toUpperCase(), line.color ? colorLabel(line.color, locale) : null]
            .filter(Boolean)
            .join(' / ')

        setChanges([
          ...unavailable.map((line) => dict.checkout.soldOutLine(line.title, describe(line))),
          ...reduced.map((line) =>
            dict.checkout.reducedLine(line.title, describe(line), line.available ?? 0),
          ),
        ])

        for (const line of unavailable) removeItem(line.lineId)
        for (const line of reduced) updateQuantity(line.lineId, line.available ?? 1)

        setError(data.error ?? dict.cart.checkoutFailed)
        setLoading(false)
        return
      }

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
        className="w-full rounded-control bg-stone-900 px-6 py-4 text-sm font-medium tracking-wide text-white uppercase transition enabled:hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:enabled:hover:bg-white"
      >
        {loading ? dict.cart.redirecting : dict.cart.checkout}
      </button>
      {error && <p className="mt-3 text-sm text-red-600 dark:text-red-400">{error}</p>}
      {changes.length > 0 && (
        <ul className="mt-2 space-y-1 text-sm text-amber-700 dark:text-amber-400">
          {changes.map((change) => (
            <li key={change}>{change}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
