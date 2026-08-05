import Link from 'next/link'
import { redirect } from 'next/navigation'

import { ChangePasswordForm } from '@/components/account/ChangePasswordForm'
import { LogoutButton } from '@/components/account/LogoutButton'
import { ProfileForm } from '@/components/account/ProfileForm'
import { type Dictionary, getDictionary, toLocale, withLocale } from '@/i18n'
import { getCurrentCustomer } from '@/lib/auth'
import { formatDate, formatPrice } from '@/lib/format'
import { getPayloadClient } from '@/lib/payload'

const statusLabel = (dict: Dictionary, status: string): string =>
  dict.orderStatus[status as keyof Dictionary['orderStatus']] ?? status

export default async function AccountPage({ params }: { params: Promise<{ lang: string }> }) {
  const lang = toLocale((await params).lang)
  const dict = getDictionary(lang)

  const customer = await getCurrentCustomer()
  if (!customer) redirect(withLocale(lang, '/account/login'))

  const payload = await getPayloadClient()
  const { docs: orders } = await payload.find({
    collection: 'orders',
    where: { customer: { equals: customer.id } },
    sort: '-createdAt',
    depth: 0,
    limit: 50,
  })

  return (
    <div className="mx-auto max-w-3xl">
      {/* Stacked on a phone: the email beside a "sign out" button left neither
          enough room, and the address is the longer of the two. */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="font-serif text-2xl text-stone-900 sm:text-3xl dark:text-stone-50">
            {dict.account.heading}
          </h1>
          <p className="mt-2 wrap-break-word text-stone-600 dark:text-stone-300">
            {dict.account.signedInAs} {customer.firstName ? `${customer.firstName} · ` : ''}
            <span dir="ltr">{customer.email}</span>
          </p>
        </div>
        <LogoutButton />
      </div>

      <section className="mt-12">
        <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-antique">
          {dict.account.yourDetails}
        </h2>
        <ProfileForm
          customerId={customer.id}
          initialFirstName={customer.firstName ?? ''}
          initialLastName={customer.lastName ?? ''}
          initialEmail={customer.email}
        />
      </section>

      <section className="mt-12">
        <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-antique">
          {dict.account.changePassword}
        </h2>
        <ChangePasswordForm />
      </section>

      <h2 className="mt-12 text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-antique">
        {dict.account.orderHistory}
      </h2>

      {orders.length === 0 ? (
        <p className="mt-4 text-stone-500 dark:text-antique">{dict.account.noOrders}</p>
      ) : (
        <ul className="mt-4 divide-y divide-stone-200 border-y border-stone-200 dark:divide-stone-800 dark:border-stone-800">
          {orders.map((order) => {
            const itemCount = (order.items ?? []).reduce(
              (sum, item) => sum + (item.quantity ?? 0),
              0,
            )
            return (
              <li key={order.id} className="flex items-center justify-between gap-4 py-4">
                <div className="min-w-0">
                  <Link
                    href={withLocale(lang, `/account/orders/${order.id}`)}
                    className="inline-flex min-h-11 items-center font-medium text-stone-900 underline-offset-4 hover:underline sm:min-h-0 dark:text-stone-100"
                  >
                    {dict.account.orderNumber(order.id)}
                  </Link>
                  <p className="mt-1 text-sm text-stone-500 dark:text-antique">
                    {formatDate(order.createdAt, lang)} · {dict.account.itemCount(itemCount)} ·{' '}
                    {statusLabel(dict, order.status)}
                  </p>
                </div>
                <p className="shrink-0 text-stone-900 dark:text-stone-100">
                  {formatPrice(order.total, lang)}
                </p>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
