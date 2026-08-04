import { NextResponse } from 'next/server'
import type Stripe from 'stripe'

import { type Locale, getDictionary, toLocale, withLocale } from '@/i18n'
import { colorLabel } from '@/lib/colors'
import { getPayloadClient } from '@/lib/payload'
import { getStripe } from '@/lib/stripe'

export const runtime = 'nodejs'

/** Our locales mapped onto the locales Stripe Checkout actually supports. */
const STRIPE_LOCALE: Record<Locale, Stripe.Checkout.SessionCreateParams.Locale> = {
  en: 'en',
  ar: 'auto',
}

type IncomingItem = {
  productId: number
  size: string
  color: string
  quantity: number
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
    let total = 0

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
      if (!product) continue

      const variant = (product.variants ?? []).find(
        (v) => v.size === item.size && v.color === item.color,
      )
      if (!variant || variant.stock < 1) continue

      const quantity = Math.max(1, Math.min(Math.floor(Number(item.quantity) || 1), variant.stock))
      const unitPrice = product.price
      const lineTotal = unitPrice * quantity
      total += lineTotal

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
      return NextResponse.json({ error: dict.checkout.nothingPurchasable }, { status: 400 })
    }

    // Fail fast (before creating an order) if Stripe isn't configured.
    const stripe = getStripe()

    // If a customer is signed in, attach the order to them (from the auth cookie).
    const { user } = await payload.auth({ headers: request.headers })
    const customerId = user?.collection === 'customers' ? user.id : undefined

    // 1) Record a pending order before sending the customer to Stripe.
    const order = await payload.create({
      collection: 'orders',
      data: { status: 'pending', total, currency: 'usd', items: orderItems, customer: customerId },
    })

    // 2) Create the hosted Checkout Session, linked back to the order.
    const origin =
      request.headers.get('origin') ??
      process.env.NEXT_PUBLIC_SERVER_URL ??
      'http://localhost:3000'
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      // Stripe's hosted Checkout has no Arabic locale in its supported set, so
      // Arabic shoppers get 'auto' — Stripe then picks from their browser's
      // Accept-Language rather than being pinned to English. Both redirect URLs
      // still land back on the locale the shopper started in.
      locale: STRIPE_LOCALE[locale],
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
