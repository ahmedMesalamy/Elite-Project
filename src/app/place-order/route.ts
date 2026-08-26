import { NextResponse } from 'next/server'

import { getDictionary, toLocale } from '@/i18n'
import {
  parseCheckoutDetails,
  normalizeEgyptPhone,
  validateCheckoutDetails,
} from '@/lib/checkout-form'
import { findDeliveryZone } from '@/lib/delivery'
import { decrementStock } from '@/lib/inventory'
import { sendOrderPlacedEmails } from '@/lib/order-email'
import { getPayloadClient } from '@/lib/payload'
import { cartTotals } from '@/lib/promotions'
import { getSiteContent } from '@/lib/site-settings'

export const runtime = 'nodejs'

/**
 * Places an order without taking payment.
 *
 * This is the checkout while card payments are switched off: the shopper leaves
 * their details, the shop records the order and emails both parties, and
 * somebody rings to confirm it. `/checkout-session` — the Stripe path — is
 * still here and still works; nothing on the storefront points at it, and
 * turning payments back on is a matter of pointing the checkout button there
 * again rather than rebuilding this.
 *
 * The rules it will not bend on are the same ones that route holds to:
 *
 *   - Prices come out of Postgres, never off the request. The browser says
 *     *which* variant and how many; everything with a currency on it is
 *     re-derived here.
 *   - The delivery charge is re-read from the governorate row rather than
 *     trusted from the form, for the same reason.
 *   - A bag that no longer matches stock is refused rather than quietly
 *     shrunk, so nobody is called about an order that is not what they placed.
 */

type IncomingItem = {
  /** The cart's own id for this line, echoed back so the browser can fix it. */
  lineId: string
  productId: number
  size: string
  color: string
  quantity: number
  /** Only used to name a product that has since been deleted. */
  title?: string
}

/** A bag line the server could not honour as sent. */
type RejectedLine = {
  lineId: string
  title: string
  size: string
  color: string
  /** Present when the line survives at a smaller quantity. */
  available?: number
}

export async function POST(request: Request) {
  let payloadLogger: { error: (obj: unknown, msg: string) => void } | null = null

  try {
    const body = (await request.json()) as {
      items?: IncomingItem[]
      locale?: string
      details?: unknown
    }
    const locale = toLocale(body.locale)
    const dict = getDictionary(locale)
    const { items } = body

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: dict.checkout.emptyBag }, { status: 400 })
    }

    // The form, coerced to strings and checked by the same function the browser
    // ran. A request that skips the page entirely lands here all the same.
    const details = parseCheckoutDetails(body.details)
    const fieldErrors = validateCheckoutDetails(details, dict)
    if (Object.keys(fieldErrors).length > 0) {
      return NextResponse.json(
        { error: dict.checkoutForm.errors.summary, fieldErrors },
        { status: 400 },
      )
    }

    const payload = await getPayloadClient()
    payloadLogger = payload.logger

    // Where it is going, and what that costs — read now, from the database,
    // rather than taken from the form that quoted it.
    const zone = await findDeliveryZone(payload, Number(details.governorate), locale)
    if (!zone) {
      return NextResponse.json(
        {
          error: dict.checkoutForm.errors.summary,
          fieldErrors: { governorate: dict.checkoutForm.errors.governorateUnavailable },
        },
        { status: 409 },
      )
    }

    const orderItems: {
      product: number
      title: string
      size: string
      color: string
      quantity: number
      unitPrice: number
      lineTotal: number
    }[] = []
    // Lines we cannot honour, and lines we can only partly honour. Both are
    // reported rather than skipped: an order confirmed by phone against a bag
    // the shopper never saw is the one outcome nobody would accept.
    const unavailable: RejectedLine[] = []
    const reduced: RejectedLine[] = []

    for (const item of items) {
      const product = await payload.findByID({
        collection: 'products',
        id: item.productId,
        depth: 0,
        disableErrors: true,
        locale,
      })
      // The product itself is gone (deleted or unpublished since it was added).
      // We have no title to show, so describe it with what the bag remembers.
      if (!product) {
        unavailable.push({
          lineId: item.lineId,
          title: item.title ?? '',
          size: item.size,
          color: item.color,
        })
        continue
      }

      const variant = (product.variants ?? []).find(
        (v) => v.size === item.size && v.color === item.color,
      )
      if (!variant || variant.stock < 1) {
        unavailable.push({
          lineId: item.lineId,
          title: product.title,
          size: item.size,
          color: item.color,
        })
        continue
      }

      const wanted = Math.max(1, Math.floor(Number(item.quantity) || 1))
      const quantity = Math.min(wanted, variant.stock)
      if (quantity < wanted) {
        reduced.push({
          lineId: item.lineId,
          title: product.title,
          size: item.size,
          color: item.color,
          available: variant.stock,
        })
      }

      orderItems.push({
        product: product.id,
        title: product.title,
        size: item.size,
        color: item.color,
        quantity,
        unitPrice: product.price,
        lineTotal: product.price * quantity,
      })
    }

    if (orderItems.length === 0) {
      return NextResponse.json(
        { error: dict.checkout.nothingPurchasable, unavailable, reduced },
        { status: 409 },
      )
    }

    // Something in the bag changed while the form was being filled in. Stop
    // short of placing it and let the shopper look at the corrected bag first.
    if (unavailable.length > 0 || reduced.length > 0) {
      return NextResponse.json(
        { error: dict.checkout.bagChanged, unavailable, reduced },
        { status: 409 },
      )
    }

    // The offers, re-derived server-side over the prices just read out of
    // Postgres — the same call the checkout page made for display, run again
    // here over inputs it does not have to trust. See src/lib/promotions.ts.
    const { promotions } = await getSiteContent(locale)
    const totals = cartTotals(
      orderItems.map((item) => ({ price: item.unitPrice, quantity: item.quantity })),
      promotions,
      zone.deliveryFee,
    )

    // If a customer is signed in, attach the order to them (from the auth cookie).
    const { user } = await payload.auth({ headers: request.headers })
    const customerId = user?.collection === 'customers' ? user.id : undefined

    const order = await payload.create({
      collection: 'orders',
      data: {
        status: 'pending',
        paymentMethod: 'cod',
        // The email has no browser to infer a language from, so the order
        // carries the one the shopper was reading when they placed it.
        locale,
        customerName: details.fullName,
        // Stored in one canonical form so it can be dialled from the panel
        // without being retyped; the validator already proved it is one.
        phone: normalizeEgyptPhone(details.phone) ?? details.phone,
        email: details.email,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        total: totals.total,
        currency: 'usd',
        items: orderItems,
        customer: customerId,
        notes: details.notes || undefined,
        shippingAddress: {
          governorate: zone.id,
          // The name as well as the link: the row can be renamed or deleted,
          // and a past order should still say where it was going.
          state: zone.name,
          city: details.city,
          line1: details.street,
          line2: details.building || undefined,
          landmark: details.landmark || undefined,
          country: dict.checkoutForm.country,
        },
        // Set in the same write as the items it describes, so the cancellation
        // hook can never see an order holding stock without knowing it does.
        stockAdjusted: true,
      },
    })

    // Held now rather than at confirmation. Without a payment gate the
    // alternative is selling the last shirt five times and finding out on the
    // fifth phone call; cancelling the order hands the items straight back
    // (see the afterChange hook in src/collections/Orders.ts).
    await decrementStock(payload, order.items)

    // Best-effort, and deliberately after the order is saved: a mail server
    // having a bad afternoon must not lose an order that is already placed.
    // `sendOrderPlacedEmails` logs each failure and sends the other copy.
    await sendOrderPlacedEmails(payload, order, { estimate: zone.estimate })

    return NextResponse.json({ orderId: order.id })
  } catch (error) {
    console.error('Place order error:', error)
    payloadLogger?.error({ err: error }, 'Order could not be placed')
    // This catch also covers a malformed request body, so re-derive the
    // dictionary defensively rather than reusing one from the try block.
    return NextResponse.json({ error: getDictionary('en').checkout.couldNotStart }, { status: 500 })
  }
}
