'use client'

import { createContext, useContext, type ReactNode } from 'react'

import type { Promotions } from '@/lib/promotions'

/**
 * Carries the shop's offers into the Client Components that have to price a bag.
 *
 * The bag page is the reason this exists. It runs in the browser — it reads the
 * cart out of localStorage — but the offers live in Postgres, and fetching them
 * from the client would mean a spinner over the order summary on a page whose
 * whole job is showing somebody a total. The layout already reads Site Settings
 * to render the header, so it passes the same resolved answer down and the bag
 * page has it on first paint.
 *
 * This is for *display*. Nothing here is trusted: `/checkout-session` re-reads
 * the offers server-side and re-derives the total from database prices before a
 * card is charged, exactly as it already does for item prices.
 */
const PromotionsContext = createContext<Promotions | null>(null)

export function PromotionsProvider({
  promotions,
  children,
}: {
  promotions: Promotions
  children: ReactNode
}) {
  // No memo: this value is built on the server once per render of the layout and
  // is referentially stable for the life of the page.
  return <PromotionsContext.Provider value={promotions}>{children}</PromotionsContext.Provider>
}

export function usePromotions(): Promotions {
  const context = useContext(PromotionsContext)
  if (!context) throw new Error('usePromotions must be used within a PromotionsProvider')
  return context
}
