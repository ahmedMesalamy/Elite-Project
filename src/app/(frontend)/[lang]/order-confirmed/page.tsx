import { OrderConfirmed } from '@/components/checkout/OrderConfirmed'
import { getCurrentCustomer } from '@/lib/auth'

/**
 * Where an order lands once it has been placed.
 *
 * Reached two ways, and the copy has to be true of both: from `/checkout`,
 * where nothing has been paid and somebody is about to phone the shopper, and
 * from Stripe's redirect if card payments are ever switched back on. It no
 * longer claims a payment succeeded — that sentence was only ever true of the
 * second route, and every order takes the first one today.
 *
 * A Server Component so the order number comes off `searchParams` directly and
 * the sign-in check happens here. The "view this order" link goes to a page
 * that filters on the signed-in account, so offering it to a guest would send
 * them to a login screen for an order their browser has no way to prove is
 * theirs — most shoppers here never make an account.
 */
export default async function OrderConfirmedPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = (await searchParams).order
  const orderId = (Array.isArray(raw) ? raw[0] : raw)?.trim() || null

  const customer = orderId ? await getCurrentCustomer() : null

  return <OrderConfirmed orderId={orderId} canViewOrder={Boolean(customer)} />
}
