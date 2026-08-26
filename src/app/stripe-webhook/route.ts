import { NextResponse } from 'next/server'
import type Stripe from 'stripe'

import { decrementStock } from '@/lib/inventory'
import { sendOrderConfirmation } from '@/lib/order-email'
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
    return NextResponse.json(
      { error: 'Invalid signature or Stripe not configured.' },
      { status: 400 },
    )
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
          // Stripe collected and validated the delivery address during checkout;
          // copy it onto the order so the shop has somewhere to send the parcel.
          const details = session.collected_information?.shipping_details ?? null
          const address = details?.address

          const paid = await payload.update({
            collection: 'orders',
            id: orderId,
            data: {
              status: 'paid',
              email: session.customer_details?.email ?? undefined,
              // The recipient and the number now live on the order rather than
              // inside the address group, alongside the ones the cash-on-
              // delivery checkout collects — one place to look whichever way
              // the order arrived.
              customerName: details?.name ?? session.customer_details?.name ?? undefined,
              phone: session.customer_details?.phone ?? undefined,
              stripePaymentIntentId:
                typeof session.payment_intent === 'string' ? session.payment_intent : undefined,
              shippingAddress: address
                ? {
                    line1: address.line1 ?? undefined,
                    line2: address.line2 ?? undefined,
                    city: address.city ?? undefined,
                    // Stripe's `state` is the governorate for an Egyptian
                    // address. There is no row to link it to — Stripe collects
                    // free text, not a choice from this shop's list — so only
                    // the name is recorded, which is what the address prints.
                    state: address.state ?? undefined,
                    postalCode: address.postal_code ?? undefined,
                    country: address.country ?? undefined,
                  }
                : undefined,
              // Marks the items as held, so cancelling this order later hands
              // them back exactly once. Set in the same write as the status.
              stockAdjusted: true,
            },
          })
          await decrementStock(payload, order.items)

          // Best-effort: a receipt that fails to send must not fail the webhook,
          // or Stripe retries and the order gets finalized twice.
          try {
            await sendOrderConfirmation(payload, paid)
          } catch (error) {
            payload.logger.error({ err: error }, 'Order confirmation email failed')
          }
        }
      } catch (error) {
        console.error('Failed to finalize order:', error)
        return NextResponse.json({ error: 'Order update failed.' }, { status: 500 })
      }
    }
  }

  return NextResponse.json({ received: true })
}
