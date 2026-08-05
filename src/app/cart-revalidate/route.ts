import { NextResponse } from 'next/server'

import { toLocale } from '@/i18n'
import { getPayloadClient } from '@/lib/payload'

export const runtime = 'nodejs'

/**
 * Re-reads the bag against the database.
 *
 * The cart lives in localStorage and keeps a snapshot of each line — title,
 * price, image, the stock that was available when it was added. That snapshot
 * is what makes a bag survive a page reload, but it also means a bag opened a
 * week later shows last week's prices. The server re-prices at checkout, so the
 * shopper was never overcharged; they were simply shown one total and charged
 * another, which is worse than it sounds when it happens on the payment step.
 *
 * This endpoint answers "what are these lines actually worth now", and the cart
 * page applies the answer before the shopper reads the total. It deliberately
 * returns facts rather than a corrected bag: deciding what to do about a line
 * that vanished belongs to the client, which owns the storage.
 */
export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      locale?: string
      lines?: { lineId: string; productId: number; size: string; color: string }[]
    }
    const lines = body.lines
    if (!Array.isArray(lines) || lines.length === 0) return NextResponse.json({ lines: [] })

    const locale = toLocale(body.locale)
    const payload = await getPayloadClient()

    // One query for the whole bag rather than one per line.
    const { docs } = await payload.find({
      collection: 'products',
      where: { id: { in: [...new Set(lines.map((line) => line.productId))] } },
      depth: 0,
      limit: lines.length,
      locale,
    })
    const byId = new Map(docs.map((product) => [product.id, product]))

    const result = lines.map((line) => {
      const product = byId.get(line.productId)
      if (!product) return { lineId: line.lineId, gone: true as const }

      const variant = (product.variants ?? []).find(
        (v) => v.size === line.size && v.color === line.color,
      )
      if (!variant) return { lineId: line.lineId, gone: true as const }

      return {
        lineId: line.lineId,
        gone: false as const,
        title: product.title,
        price: product.price,
        maxStock: variant.stock,
      }
    })

    return NextResponse.json({ lines: result })
  } catch {
    // A failure here must never block the bag — the cart keeps showing its
    // snapshot, and checkout still re-prices server-side before charging.
    return NextResponse.json({ lines: [] }, { status: 200 })
  }
}
