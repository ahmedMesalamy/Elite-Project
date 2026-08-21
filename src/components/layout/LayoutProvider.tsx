'use client'

import { createContext, useContext, type ReactNode } from 'react'

import { LAYOUT_DEFAULTS, type LayoutSettings } from '@/lib/layout'

/**
 * Carries the shop's layout choices into the Client Components that render
 * products.
 *
 * The saved-items page is why this exists. The list of ids lives in the
 * browser, so the page runs there — but the grid density and the card treatment
 * live in Postgres, and a page that fetched them itself would lay its products
 * out one way and then rearrange them a moment later.
 *
 * Separate from `PromotionsProvider` rather than folded into one site-wide
 * context: they answer to different tabs in the admin panel and change on
 * different schedules, and a component that needs a grid density should not
 * re-render because a delivery threshold moved.
 *
 * Falls back to the shipped layout rather than throwing, unlike the promotions
 * context. Nothing here is a fact about money — a card rendered at the default
 * density is a page that looks slightly wrong, where a bag priced against
 * missing offers is a page that lies.
 */
const LayoutContext = createContext<LayoutSettings>(LAYOUT_DEFAULTS)

export function LayoutProvider({
  layout,
  children,
}: {
  layout: LayoutSettings
  children: ReactNode
}) {
  // No memo: built on the server once per render of the root layout, so it is
  // referentially stable for the life of the page.
  return <LayoutContext.Provider value={layout}>{children}</LayoutContext.Provider>
}

export function useLayout(): LayoutSettings {
  return useContext(LayoutContext)
}
