import type { Payload } from 'payload'

import type { Order } from '@/payload-types'

/**
 * Reduce variant stock for the items in a paid order.
 *
 * Items are grouped by product so a product with several purchased variants is
 * fetched and updated exactly once (avoids a stale-read overwrite). Stock never
 * goes below zero.
 */
export async function decrementStock(payload: Payload, items: Order['items']): Promise<void> {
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
    })
    if (!product) continue

    const variants = (product.variants ?? []).map((variant) => {
      const purchased = productItems.find(
        (item) => item.size === variant.size && item.color === variant.color,
      )
      if (!purchased) return variant
      return { ...variant, stock: Math.max(0, variant.stock - (purchased.quantity ?? 0)) }
    })

    await payload.update({ collection: 'products', id: productId, data: { variants } })
  }
}
