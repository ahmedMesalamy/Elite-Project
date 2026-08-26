import { NextResponse } from 'next/server'
import type Stripe from 'stripe'

import { type Locale, getDictionary, toLocale, withLocale } from '@/i18n'
import { colorLabel } from '@/lib/colors'
import { getPayloadClient } from '@/lib/payload'
import { cartTotals } from '@/lib/promotions'
import { SHIPPING_COUNTRIES } from '@/lib/shipping'
import { getSiteContent } from '@/lib/site-settings'
import { getStripe } from '@/lib/stripe'

export const runtime = 'nodejs'

/** Our locales mapped onto the locales Stripe Checkout actually supports. */
const STRIPE_LOCALE: Record<Locale, Stripe.Checkout.SessionCreateParams.Locale> = {
  en: 'en',
  ar: 'auto',
}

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
export type RejectedLine = {
  lineId: string
  title: string
  size: string
  color: string
  /** Present when the line survives at a smaller quantity. */
  available?: number
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { items?: IncomingItem[]; locale?: string }
    const { items } = body
    // The shopper's language, sent by the cart. Anything unrecognised falls
    // back to English rather than failing the checkout.
    const locale = toLocale(body.locale)
    const dict = getDictionary(locale)

    if (!Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: dict.checkout.emptyBag }, { status: 400 })
    }

    const payload = await getPayloadClient()
    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = []
    const orderItems: {
      product: number
      title: string
      size: string
      color: string
      quantity: number
      unitPrice: number
      lineTotal: number
    }[] = []
    // Lines we cannot honour, and lines we can only partly honour. Both used to
    // be skipped in silence, which meant a shopper who added the last two of
    // something and paid an hour later was charged for one — or for nothing but
    // the rest of their bag — with no indication anything had changed.
    const unavailable: RejectedLine[] = []
    const reduced: RejectedLine[] = []

    // Re-price every line from the database. NEVER trust prices from the client —
    // the browser only tells us *which* variant and how many.
    for (const item of items) {
      // Fetch in the shopper's locale so the title on the Stripe page and on
      // the order record matches the language they were browsing in.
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
      const unitPrice = product.price
      const lineTotal = unitPrice * quantity

      orderItems.push({
        product: product.id,
        title: product.title,
        size: item.size,
        color: item.color,
        quantity,
        unitPrice,
        lineTotal,
      })
      lineItems.push({
        quantity,
        price_data: {
          currency: 'usd',
          unit_amount: Math.round(unitPrice * 100), // Stripe works in cents
          product_data: {
            // The size code stays Latin (it's what's on the label); the color
            // is translated for display only — `orderItems` above keeps the
            // canonical English value for the permanent record.
            name: `${product.title} — ${item.size.toUpperCase()} / ${colorLabel(item.color, locale)}`,
          },
        },
      })
    }

    if (lineItems.length === 0) {
      return NextResponse.json(
        { error: dict.checkout.nothingPurchasable, unavailable, reduced },
        { status: 409 },
      )
    }

    // Something in the bag changed while it sat there. Stop short of payment and
    // let the shopper look at the corrected bag first: charging them for a
    // quietly smaller order is the one outcome nobody would accept.
    if (unavailable.length > 0 || reduced.length > 0) {
      return NextResponse.json(
        { error: dict.checkout.bagChanged, unavailable, reduced },
        { status: 409 },
      )
    }

    // Fail fast (before creating an order) if Stripe isn't configured.
    const stripe = getStripe()

    // Re-derive the offers here, server-side. The bag page already showed the
    // shopper a total from this same function — but over prices the browser was
    // holding, which is exactly the input this route refuses to trust. This run
    // is over the prices just read out of Postgres, and it is the one that gets
    // charged. See src/lib/promotions.ts.
    const { promotions } = await getSiteContent(locale)
    const totals = cartTotals(
      orderItems.map((item) => ({ price: item.unitPrice, quantity: item.quantity })),
      promotions,
    )

    /**
     * The free items, expressed in the only shape Stripe Checkout accepts.
     *
     * There is no negative line item, and marking down the lines the offer
     * happened to pick would misreport what each product sold for — the order
     * record and the receipt would disagree about the price of a shirt. A
     * one-off coupon keeps the line items honest and shows the offer by name on
     * the hosted page, and Stripe applies it to the goods before adding the
     * shipping rate, which is the order this shop's arithmetic assumes.
     */
    const discounts: Stripe.Checkout.SessionCreateParams.Discount[] = []
    if (totals.discount > 0 && promotions.freeItem) {
      const coupon = await stripe.coupons.create({
        amount_off: Math.round(totals.discount * 100),
        currency: 'usd',
        duration: 'once',
        // Stripe caps this at 40 characters and prints it on the checkout page,
        // so it is the short label rather than the banner sentence.
        name: dict.offers
          .freeItemLabel(promotions.freeItem.buyQuantity, promotions.freeItem.freeQuantity)
          .slice(0, 40),
        // This bag, once. The id travels in the checkout URL, and without these
        // two it would be a working discount code for anyone who reads it.
        max_redemptions: 1,
        redeem_by: Math.floor(Date.now() / 1000) + 60 * 60,
      })
      discounts.push({ coupon: coupon.id })
    }

    // If a customer is signed in, attach the order to them (from the auth cookie).
    const { user } = await payload.auth({ headers: request.headers })
    const customerId = user?.collection === 'customers' ? user.id : undefined

    // 1) Record a pending order before sending the customer to Stripe.
    const order = await payload.create({
      collection: 'orders',
      data: {
        status: 'pending',
        // Distinguishes these from the cash-on-delivery orders `/place-order`
        // writes, which is the only kind the storefront creates today.
        paymentMethod: 'stripe',
        // The webhook has no browser to infer a language from, so the order
        // carries the one the shopper checked out in.
        locale,
        subtotal: totals.subtotal,
        discount: totals.discount,
        shipping: totals.shipping,
        total: totals.total,
        currency: 'usd',
        items: orderItems,
        customer: customerId,
      },
    })

    // 2) Create the hosted Checkout Session, linked back to the order.
    const origin =
      request.headers.get('origin') ?? process.env.NEXT_PUBLIC_SERVER_URL ?? 'http://localhost:3000'
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      // Stripe's hosted Checkout has no Arabic locale in its supported set, so
      // Arabic shoppers get 'auto' — Stripe then picks from their browser's
      // Accept-Language rather than being pinned to English. Both redirect URLs
      // still land back on the locale the shopper started in.
      locale: STRIPE_LOCALE[locale],
      // Without this a paid order arrives with nowhere to send it. Stripe
      // collects and validates the address, then hands it back on the webhook.
      shipping_address_collection: { allowed_countries: SHIPPING_COUNTRIES },
      // Empty rather than absent would be a different request; Stripe reads an
      // explicit `discounts` array as "these and no others".
      ...(discounts.length > 0 ? { discounts } : {}),
      // Charged as a Stripe shipping rate rather than an extra line item, so it
      // shows up as delivery on the receipt instead of looking like a product.
      shipping_options: [
        {
          shipping_rate_data: {
            type: 'fixed_amount',
            fixed_amount: { amount: Math.round(totals.shipping * 100), currency: 'usd' },
            display_name:
              totals.shipping === 0 ? dict.checkout.freeShipping : dict.checkout.standardShipping,
          },
        },
      ],
      success_url: `${origin}${withLocale(locale, '/order-confirmed')}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${withLocale(locale, '/cart')}`,
      metadata: { orderId: String(order.id) },
    })

    // 3) Remember the Stripe session id on the order.
    await payload.update({
      collection: 'orders',
      id: order.id,
      data: { stripeCheckoutSessionId: session.id },
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Checkout error:', error)
    // This catch also covers a malformed request body, so re-derive the
    // dictionary defensively rather than reusing one from the try block.
    return NextResponse.json({ error: getDictionary('en').checkout.couldNotStart }, { status: 500 })
  }
}
