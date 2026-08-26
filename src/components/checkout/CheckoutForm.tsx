'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'

import { useCart } from '@/components/cart/CartProvider'
import { useI18n } from '@/components/i18n/I18nProvider'
import { usePromotions } from '@/components/promo/PromotionsProvider'
import { colorLabel } from '@/lib/colors'
import {
  EMPTY_CHECKOUT_DETAILS,
  FIELD_MAX,
  type CheckoutDetails,
  type CheckoutErrors,
  trimDetails,
  validateCheckoutDetails,
} from '@/lib/checkout-form'
import { formatPrice } from '@/lib/format'
import type { DeliveryZone } from '@/lib/governorates'
import { cartTotals } from '@/lib/promotions'

/** A bag line the server refused, as returned by /place-order. */
type RejectedLine = {
  lineId: string
  title: string
  size: string
  color: string
  available?: number
}

const fieldClass =
  'w-full rounded-control border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-line dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200'

const invalidClass = 'border-red-500 dark:border-red-500'

/**
 * The checkout form, and the running total beside it.
 *
 * The one thing worth understanding here is that the delivery charge is a
 * function of the governorate dropdown, and the total is recomputed from it on
 * every change — through `cartTotals`, the same function the bag page uses for
 * display and `/place-order` runs again server-side before writing the order.
 * Three callers, one set of rules, so the figure a shopper agrees to is the
 * figure that gets recorded.
 */
export function CheckoutForm({
  zones,
  defaults,
}: {
  zones: DeliveryZone[]
  defaults: { fullName: string; email: string }
}) {
  const router = useRouter()
  const { items, hydrated, updateQuantity, removeItem, clear } = useCart()
  const { dict, locale, href, dir } = useI18n()
  const promotions = usePromotions()
  const formId = useId()

  const [details, setDetails] = useState<CheckoutDetails>({
    ...EMPTY_CHECKOUT_DETAILS,
    ...defaults,
  })
  const [errors, setErrors] = useState<CheckoutErrors>({})
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [changes, setChanges] = useState<string[]>([])
  const [submitting, setSubmitting] = useState(false)

  const copy = dict.checkoutForm

  const zone = useMemo(
    () => zones.find((candidate) => String(candidate.id) === details.governorate) ?? null,
    [zones, details.governorate],
  )

  // Priced against the chosen governorate's fee, or — before one is chosen —
  // against the shop's fallback rate, which is what the bag page was already
  // quoting. Either way the delivery row below says which of the two it is.
  const totals = useMemo(
    () => cartTotals(items, promotions, zone?.deliveryFee),
    [items, promotions, zone],
  )

  const set = (field: keyof CheckoutDetails) => (value: string) => {
    setDetails((current) => ({ ...current, [field]: value }))
    // Clear this field's error as soon as it is touched. Re-validating the
    // whole form on every keystroke would mark fields red before they have
    // been filled in, which is how a form starts shouting at someone for not
    // having finished typing.
    setErrors((current) => (current[field] ? { ...current, [field]: undefined } : current))
    // And retire the summary above the button. It reads "check the highlighted
    // fields", which stops being true the moment the last highlighted field is
    // corrected — leaving it up points at nothing and makes a filled-in form
    // look rejected. The next submit re-derives it if anything is still wrong.
    setSubmitError(null)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitError(null)
    setChanges([])

    const trimmed = trimDetails(details)
    const found = validateCheckoutDetails(trimmed, dict)
    if (Object.keys(found).length > 0) {
      setErrors(found)
      setSubmitError(copy.errors.summary)
      // Put the caret in the first thing that needs fixing rather than leaving
      // the shopper to hunt for the red one.
      document.getElementById(`${formId}-${Object.keys(found)[0]}`)?.focus()
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch('/place-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Send only the variant + quantity; the server looks up real prices and
        // re-reads the delivery charge from the governorate itself.
        body: JSON.stringify({
          locale,
          details: trimmed,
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

      if (!response.ok) {
        // Field-level complaints — a bad phone number, a governorate that has
        // been switched off since the page loaded.
        if (data.fieldErrors) {
          setErrors(data.fieldErrors as CheckoutErrors)
          setSubmitError(data.error ?? copy.errors.summary)
          setSubmitting(false)
          return
        }

        // 409 with lines on it means the bag no longer matches stock. Correct
        // it here and say exactly what changed, rather than placing an order
        // for something we cannot send.
        const unavailable: RejectedLine[] = data.unavailable ?? []
        const reduced: RejectedLine[] = data.reduced ?? []
        if (unavailable.length > 0 || reduced.length > 0) {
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
        }

        setSubmitError(data.error ?? copy.errors.failed)
        setSubmitting(false)
        return
      }

      // The order exists and both emails are away. Empty the bag before
      // navigating so a back button cannot re-submit what was just placed.
      clear()
      router.push(href(`/order-confirmed?order=${data.orderId}`))
    } catch {
      setSubmitError(copy.errors.failed)
      setSubmitting(false)
    }
  }

  if (!hydrated) {
    return (
      <p className="py-24 text-center text-stone-400 dark:text-smoke">{dict.cart.loadingBag}</p>
    )
  }

  if (items.length === 0) {
    return (
      <Empty heading={copy.emptyHeading} body={copy.emptyBody}>
        <Link
          href={href()}
          className="mt-8 inline-block rounded-control btn-primary px-6 py-3 text-sm font-medium tracking-wide uppercase"
        >
          {dict.common.continueShopping}
        </Link>
      </Empty>
    )
  }

  // No governorate is deliverable — every row switched off, or none created.
  // Showing a form that cannot quote a delivery charge would take an order the
  // shop has no way to price.
  if (zones.length === 0) {
    return (
      <Empty heading={copy.noZonesHeading} body={copy.noZonesBody}>
        <Link
          href={href('/cart')}
          className="mt-8 inline-block text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
        >
          {copy.backToBag}
        </Link>
      </Empty>
    )
  }

  const field = (
    name: keyof CheckoutDetails,
    label: string,
    options: {
      type?: string
      placeholder?: string
      hint?: string
      optional?: boolean
      ltr?: boolean
      textarea?: boolean
      autoComplete?: string
    } = {},
  ) => {
    const id = `${formId}-${name}`
    const error = errors[name]
    const describedBy =
      [error ? `${id}-error` : null, options.hint ? `${id}-hint` : null]
        .filter(Boolean)
        .join(' ') || undefined
    const shared = {
      id,
      name,
      value: details[name],
      // `dir="ltr"` on the fields that always hold Latin characters — a phone
      // number or an email typed into an RTL field puts the caret and the
      // digits on the wrong sides of each other.
      dir: options.ltr ? ('ltr' as const) : undefined,
      autoComplete: options.autoComplete,
      placeholder: options.placeholder,
      'aria-invalid': error ? true : undefined,
      'aria-describedby': describedBy,
      onChange: (event: { target: { value: string } }) => set(name)(event.target.value),
      className: `mt-1 ${fieldClass} ${error ? invalidClass : ''}`,
    }

    return (
      <div>
        <label htmlFor={id} className="text-sm text-stone-600 dark:text-smoke">
          {label}
          {options.optional && (
            <span className="ms-2 text-xs text-stone-400 dark:text-stone-500">{copy.optional}</span>
          )}
        </label>
        {options.textarea ? (
          <textarea {...shared} rows={3} maxLength={FIELD_MAX.notes} />
        ) : (
          <input {...shared} type={options.type ?? 'text'} />
        )}
        {options.hint && !error && (
          <p id={`${id}-hint`} className="mt-1 text-xs text-stone-400 dark:text-stone-500">
            {options.hint}
          </p>
        )}
        {error && (
          <p id={`${id}-error`} className="mt-1 text-xs text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </div>
    )
  }

  const governorateId = `${formId}-governorate`

  return (
    <div>
      <h1 className="font-serif text-2xl text-stone-900 sm:text-3xl md:text-4xl dark:text-stone-50">
        {copy.heading}
      </h1>
      <p className="mt-2 max-w-xl text-sm text-stone-500 dark:text-smoke">{copy.subheading}</p>

      {changes.length > 0 && (
        <div className="mt-6 rounded-control border border-amber-300 bg-amber-50 px-4 py-3 dark:border-amber-500/40 dark:bg-amber-500/10">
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

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 gap-12 sm:mt-10 lg:grid lg:grid-cols-[1fr_20rem] lg:items-start"
      >
        <div className="space-y-8">
          <fieldset className="space-y-4">
            <legend className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-smoke">
              {copy.contactHeading}
            </legend>
            {field('fullName', copy.fullName, {
              placeholder: copy.fullNamePlaceholder,
              autoComplete: 'name',
            })}
            <div className="grid gap-4 sm:grid-cols-2">
              {field('phone', copy.phone, {
                type: 'tel',
                placeholder: copy.phonePlaceholder,
                hint: copy.phoneHint,
                ltr: true,
                autoComplete: 'tel',
              })}
              {field('email', copy.email, {
                type: 'email',
                hint: copy.emailHint,
                ltr: true,
                autoComplete: 'email',
              })}
            </div>
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-smoke">
              {copy.addressHeading}
            </legend>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor={governorateId} className="text-sm text-stone-600 dark:text-smoke">
                  {copy.governorate}
                </label>
                <select
                  id={governorateId}
                  name="governorate"
                  value={details.governorate}
                  onChange={(event) => set('governorate')(event.target.value)}
                  aria-invalid={errors.governorate ? true : undefined}
                  aria-describedby={
                    errors.governorate ? `${governorateId}-error` : `${governorateId}-hint`
                  }
                  className={`mt-1 ${fieldClass} ${errors.governorate ? invalidClass : ''}`}
                >
                  <option value="">{copy.governoratePlaceholder}</option>
                  {zones.map((option) => (
                    <option key={option.id} value={option.id}>
                      {/* The fee in the option itself, so the choice is made
                          with its cost visible rather than discovered in the
                          summary afterwards. */}
                      {option.name} — {formatPrice(option.deliveryFee, locale)}
                    </option>
                  ))}
                </select>
                {errors.governorate ? (
                  <p
                    id={`${governorateId}-error`}
                    className="mt-1 text-xs text-red-600 dark:text-red-400"
                  >
                    {errors.governorate}
                  </p>
                ) : (
                  <p
                    id={`${governorateId}-hint`}
                    className="mt-1 text-xs text-stone-400 dark:text-stone-500"
                  >
                    {zone?.estimate ? copy.estimate(zone.estimate) : copy.governorateHint}
                  </p>
                )}
              </div>
              {field('city', copy.city, {
                placeholder: copy.cityPlaceholder,
                autoComplete: 'address-level2',
              })}
            </div>

            {field('street', copy.street, {
              placeholder: copy.streetPlaceholder,
              autoComplete: 'address-line1',
            })}
            <div className="grid gap-4 sm:grid-cols-2">
              {field('building', copy.building, {
                optional: true,
                autoComplete: 'address-line2',
              })}
              {field('landmark', copy.landmark, { optional: true, hint: copy.landmarkHint })}
            </div>
            {field('notes', copy.notes, {
              optional: true,
              textarea: true,
              placeholder: copy.notesPlaceholder,
            })}
          </fieldset>
        </div>

        {/* Summary */}
        <aside className="mt-10 h-fit rounded-control border border-stone-200 p-4 sm:p-6 lg:mt-0 lg:sticky lg:top-6 dark:border-line">
          <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-smoke">
            {dict.cart.summary}
          </h2>

          <ul className="mt-4 space-y-3 border-b border-stone-200 pb-4 dark:border-line">
            {items.map((item) => (
              <li key={item.lineId} className="flex justify-between gap-3 text-sm">
                <span className="min-w-0 text-stone-600 dark:text-smoke">
                  <span className="wrap-break-word text-stone-900 dark:text-stone-100">
                    {item.title}
                  </span>
                  <span className="block text-xs">
                    <span className="uppercase">{item.size}</span> ·{' '}
                    <span className="capitalize">{colorLabel(item.color, locale)}</span> ×{' '}
                    {item.quantity}
                  </span>
                </span>
                <span className="shrink-0 text-stone-900 dark:text-stone-100">
                  {formatPrice(item.price * item.quantity, locale)}
                </span>
              </li>
            ))}
          </ul>

          <div className="mt-4 flex justify-between text-sm">
            <span className="text-stone-600 dark:text-smoke">{dict.cart.subtotal}</span>
            <span className="text-stone-900 dark:text-stone-100">
              {formatPrice(totals.subtotal, locale)}
            </span>
          </div>

          {totals.discount > 0 && promotions.freeItem && (
            <div className="mt-2 flex justify-between gap-3 text-sm text-emerald-700 dark:text-emerald-400">
              <span>
                {dict.offers.freeItemLabel(
                  promotions.freeItem.buyQuantity,
                  promotions.freeItem.freeQuantity,
                )}
              </span>
              <span data-bidi="isolate" className="shrink-0">
                −{formatPrice(totals.discount, locale)}
              </span>
            </div>
          )}

          <div className="mt-2 flex justify-between gap-3 text-sm">
            <span className="min-w-0 text-stone-600 dark:text-smoke">
              {zone ? copy.deliveryTo(zone.name) : dict.cart.shipping}
            </span>
            <span className="shrink-0 text-stone-900 dark:text-stone-100">
              {!zone ? (
                <span className="text-stone-400 dark:text-stone-500">{copy.chooseGovernorate}</span>
              ) : totals.shipping === 0 ? (
                dict.cart.free
              ) : (
                formatPrice(totals.shipping, locale)
              )}
            </span>
          </div>

          {totals.freeDelivery && totals.freeDelivery.remaining > 0 && (
            <p className="mt-2 text-xs text-stone-500 dark:text-smoke">
              {dict.cart.freeShippingProgress(formatPrice(totals.freeDelivery.remaining, locale))}
            </p>
          )}

          <div className="mt-4 flex justify-between gap-3 border-t border-stone-200 pt-4 font-medium dark:border-line">
            {/* Until a governorate is picked the delivery charge is genuinely
                unknown, so the figure below is the goods and says so. */}
            <span>{zone ? dict.cart.total : dict.cart.totalBeforeDelivery}</span>
            <span className="shrink-0">
              {formatPrice(zone ? totals.total : totals.goodsTotal, locale)}
            </span>
          </div>

          <p className="mt-4 rounded-control bg-stone-100 px-3 py-2 text-xs leading-relaxed text-stone-600 dark:bg-stone-900 dark:text-smoke">
            {copy.payOnDelivery}
          </p>

          {submitError && (
            <p role="alert" className="mt-3 text-sm text-red-600 dark:text-red-400">
              {submitError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-4 w-full rounded-control btn-primary px-6 py-4 text-sm font-medium tracking-wide uppercase"
          >
            {submitting ? copy.submitting : copy.submit}
          </button>

          <Link
            href={href('/cart')}
            className="mt-4 block text-center text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
            dir={dir}
          >
            {copy.backToBag}
          </Link>
        </aside>
      </form>
    </div>
  )
}

/** The centred "nothing to do here" panel, used for both dead ends above. */
function Empty({
  heading,
  body,
  children,
}: {
  heading: string
  body: string
  children: ReactNode
}) {
  return (
    <div className="py-24 text-center">
      <h1 className="font-serif text-3xl text-stone-900 dark:text-stone-50">{heading}</h1>
      <p className="mx-auto mt-3 max-w-md text-stone-500 dark:text-smoke">{body}</p>
      {children}
    </div>
  )
}
