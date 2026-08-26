import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import { type Dictionary, getDictionary, toLocale, withLocale } from '@/i18n'
import { getCurrentCustomer } from '@/lib/auth'
import { colorLabel } from '@/lib/colors'
import { formatDate, formatPrice } from '@/lib/format'
import { getPayloadClient } from '@/lib/payload'

type Params = { params: Promise<{ id: string; lang: string }> }

const statusLabel = (dict: Dictionary, status: string): string =>
  dict.orderStatus[status as keyof Dictionary['orderStatus']] ?? status

export async function generateMetadata({ params }: Params) {
  const { id, lang } = await params
  const dict = getDictionary(toLocale(lang))
  return { title: dict.account.orderNumber(id) }
}

/**
 * One order in full: what was bought, what it cost, and where it went.
 *
 * The order list on the account page only had room for a one-line summary, so
 * there was nowhere for a customer to check what they actually ordered.
 *
 * Access is by ownership, not by obscurity: the query filters on both the id
 * and the signed-in customer, so someone guessing order numbers gets the same
 * not-found page as someone asking for an order that doesn't exist.
 */
export default async function OrderPage({ params }: Params) {
  const { id, lang: rawLang } = await params
  const lang = toLocale(rawLang)
  const dict = getDictionary(lang)

  const customer = await getCurrentCustomer()
  if (!customer) redirect(withLocale(lang, '/account/login'))

  const payload = await getPayloadClient()
  const { docs } = await payload.find({
    collection: 'orders',
    where: { and: [{ id: { equals: id } }, { customer: { equals: customer.id } }] },
    depth: 0,
    limit: 1,
  })
  const order = docs[0]
  if (!order) notFound()

  // Orders placed before delivery was charged have no split recorded; their
  // total was only ever the goods.
  const subtotal = order.subtotal ?? order.total
  const shipping = order.shipping ?? 0
  const address = order.shippingAddress

  return (
    <div className="mx-auto max-w-3xl">
      <Link
        href={withLocale(lang, '/account')}
        className="inline-flex min-h-11 items-center text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 sm:min-h-0 dark:text-smoke dark:hover:text-stone-100"
      >
        {dict.account.backToAccount}
      </Link>

      <h1 className="mt-4 font-serif text-2xl text-stone-900 sm:mt-6 sm:text-3xl dark:text-stone-50">
        {dict.account.orderNumber(order.id)}
      </h1>
      <p className="mt-2 text-sm text-stone-500 dark:text-smoke">
        {formatDate(order.createdAt, lang)} · {statusLabel(dict, order.status)}
      </p>

      <ul className="mt-8 divide-y divide-stone-200 border-y border-stone-200 dark:divide-line dark:border-line">
        {(order.items ?? []).map((item, index) => (
          <li key={item.id ?? index} className="flex items-baseline justify-between gap-4 py-4">
            <div className="min-w-0">
              <p className="font-medium wrap-break-word text-stone-900 dark:text-stone-100">
                {item.title}
              </p>
              <p className="mt-1 text-sm text-stone-500 dark:text-smoke">
                {item.size && <span className="uppercase">{item.size}</span>}
                {item.size && item.color ? ' · ' : ''}
                {item.color && <span>{colorLabel(item.color, lang)}</span>}
                {' × '}
                {item.quantity}
              </p>
            </div>
            <p className="shrink-0 text-stone-900 dark:text-stone-100">
              {formatPrice(item.lineTotal ?? 0, lang)}
            </p>
          </li>
        ))}
      </ul>

      <div className="mt-6 ms-auto w-full max-w-xs">
        <div className="flex justify-between text-sm">
          <span className="text-stone-600 dark:text-smoke">{dict.cart.subtotal}</span>
          <span className="text-stone-900 dark:text-stone-100">{formatPrice(subtotal, lang)}</span>
        </div>
        <div className="mt-2 flex justify-between text-sm">
          <span className="text-stone-600 dark:text-smoke">{dict.cart.shipping}</span>
          <span className="text-stone-900 dark:text-stone-100">
            {shipping === 0 ? dict.cart.free : formatPrice(shipping, lang)}
          </span>
        </div>
        <div className="mt-3 flex justify-between border-t border-stone-200 pt-3 font-medium dark:border-line">
          <span>{dict.cart.total}</span>
          <span>{formatPrice(order.total, lang)}</span>
        </div>
      </div>

      <div className="mt-10 grid gap-8 sm:grid-cols-2">
        {(order.customerName || order.phone || order.email) && (
          <section>
            <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-smoke">
              {dict.account.contactDetails}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {order.customerName && <span className="block">{order.customerName}</span>}
              {/* Phone and email are Latin whatever the page's direction, so
                  they are isolated rather than left to the paragraph's bidi. */}
              {order.phone && (
                <span className="block" dir="ltr">
                  {order.phone}
                </span>
              )}
              {order.email && (
                <span className="block" dir="ltr">
                  {order.email}
                </span>
              )}
            </p>
          </section>
        )}

        {(address?.line1 || address?.city) && (
          <section>
            <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-smoke">
              {dict.account.deliveryAddress}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-stone-600 dark:text-stone-300">
              {[
                address.line1,
                address.line2,
                address.landmark,
                // The comma of the page's own language: U+060C reads as a
                // typo in an English address, and a Latin one as machine
                // output in an Arabic one.
                [address.city, address.state].filter(Boolean).join(lang === 'ar' ? '، ' : ', '),
                address.postalCode,
                address.country,
              ]
                .filter((line) => Boolean(line && String(line).trim()))
                .map((line) => (
                  <span key={String(line)} className="block">
                    {line}
                  </span>
                ))}
            </p>
          </section>
        )}
      </div>

      {order.notes && (
        <div className="mt-8">
          <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-smoke">
            {dict.account.deliveryNotes}
          </h2>
          <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-stone-600 dark:text-stone-300">
            {order.notes}
          </p>
        </div>
      )}
    </div>
  )
}
