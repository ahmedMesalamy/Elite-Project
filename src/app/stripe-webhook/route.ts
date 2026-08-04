import { NextResponse } from 'next/server'
import type Stripe from 'stripe'

import { decrementStock } from '@/lib/inventory'
import { getPayloadClient } from '@/lib/payload'
import { getStripe } from '@/lib/stripe'

export const runtime = 'nodejs'

// Stripe calls this endpoint after a payment. It's the authoritative source of
// truth for "the order was paid" — it fires reliably even if the customer closes
// the tab, and the signature check proves the request really came from Stripe.
export async function POST(request: Request) {
  const signature = request.headers.get('stripe-signature')
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  if (!signature || !secret) {
    return NextResponse.json({ error: 'Webhook is not configured.' }, { status: 400 })
  }

  // Signature verification needs the exact raw request body.
  const rawBody = await request.text()
  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(rawBody, signature, secret)
  } catch (error) {
    console.error('Webhook signature verification failed:', error)
    return NextResponse.json({ error: 'Invalid signature or Stripe not configured.' }, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object
    const orderId = session.metadata?.orderId
    if (orderId) {
      try {
        const payload = await getPayloadClient()
        const order = await payload.findByID({
          collection: 'orders',
          id: orderId,
          depth: 0,
          disableErrors: true,
        })
        // Stripe can deliver a webhook more than once — only finalize an unpaid
        // order, so we never mark it twice or double-decrement stock.
        if (order && order.status !== 'paid') {
          await payload.update({
            collection: 'orders',
            id: orderId,
            data: {
              status: 'paid',
              email: session.customer_details?.email ?? undefined,
              stripePaymentIntentId:
                typeof session.payment_intent === 'string' ? session.payment_intent : undefined,
            },
          })
          await decrementStock(payload, order.items)
        }
      } catch (error) {
        console.error('Failed to finalize order:', error)
        return NextResponse.json({ error: 'Order update failed.' }, { status: 500 })
      }
    }
  }

  return NextResponse.json({ received: true })
}
