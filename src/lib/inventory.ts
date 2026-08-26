import type { Payload, PayloadRequest } from 'payload'

import type { Order } from '@/payload-types'

/**
 * Moves variant stock by the quantities on an order, in one direction.
 *
 * Items are grouped by product so a product with several purchased variants is
 * fetched and updated exactly once (avoids a stale-read overwrite). Stock never
 * goes below zero.
 *
 * `req` is threaded through so a call made from inside a hook joins that hook's
 * transaction rather than opening one of its own — otherwise an order could be
 * marked cancelled in a transaction that later rolls back, with the stock
 * already handed back in a separate one that does not.
 */
async function adjustStock(
  payload: Payload,
  items: Order['items'],
  direction: 1 | -1,
  req?: PayloadRequest,
): Promise<void> {
  const itemsByProduct = new Map<number, Order['items']>()
  for (const item of items ?? []) {
    const productId = typeof item.product === 'number' ? item.product : item.product?.id
    if (!productId) continue
    const list = itemsByProduct.get(productId) ?? []
    list.push(item)
    itemsByProduct.set(productId, list)
  }

  for (const [productId, productItems] of itemsByProduct) {
    const product = await payload.findByID({
      collection: 'products',
      id: productId,
      depth: 0,
      disableErrors: true,
      req,
    })
    if (!product) continue

    const variants = (product.variants ?? []).map((variant) => {
      const purchased = productItems.find(
        (item) => item.size === variant.size && item.color === variant.color,
      )
      if (!purchased) return variant
      return {
        ...variant,
        stock: Math.max(0, variant.stock + direction * (purchased.quantity ?? 0)),
      }
    })

    await payload.update({ collection: 'products', id: productId, data: { variants }, req })
  }
}

/**
 * Reduce variant stock for the items in an order that has been placed.
 *
 * Called the moment a cash-on-delivery order is created, and when a Stripe
 * order is paid. Whichever route calls it also sets `stockAdjusted` on the
 * order, which is what later tells a cancellation whether there is anything to
 * give back — see the `afterChange` hook in `src/collections/Orders.ts`.
 */
export async function decrementStock(
  payload: Payload,
  items: Order['items'],
  req?: PayloadRequest,
): Promise<void> {
  await adjustStock(payload, items, -1, req)
}

/**
 * Put an order's items back on the shelf.
 *
 * The inverse of `decrementStock`, for a cancelled order. Deliberately not
 * called on its own judgement anywhere — the Orders hook checks `stockAdjusted`
 * first, so an order whose items were never deducted cannot mint new ones.
 */
export async function restockOrder(
  payload: Payload,
  items: Order['items'],
  req?: PayloadRequest,
): Promise<void> {
  await adjustStock(payload, items, 1, req)
}
