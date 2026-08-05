'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

const STORAGE_KEY = 'elite-store-wishlist'

type WishlistContextValue = {
  /** Saved product ids, most recently saved last. */
  ids: number[]
  count: number
  /** False during SSR and the first paint, true once localStorage has loaded. */
  hydrated: boolean
  has: (productId: number) => boolean
  toggle: (productId: number) => void
  remove: (productId: number) => void
  /** Drops ids whose products no longer exist — see the wishlist page. */
  keepOnly: (productIds: number[]) => void
}

const WishlistContext = createContext<WishlistContextValue | null>(null)

/**
 * The shopper's saved products, kept in localStorage.
 *
 * Only ids are stored, unlike the cart which keeps a snapshot of each line.
 * The cart needs that snapshot so a bag survives a product being edited
 * mid-checkout; a wishlist wants the opposite — you save a product to come back
 * to it later, by which time its price, title and photo may all have changed,
 * and the stale copy would be the wrong thing to show. The page resolves ids
 * against the API on load, so what you see is always current and in your
 * language.
 *
 * The trade-off: saved items live in one browser rather than on the account.
 * Moving them server-side means a field on Customers and a schema migration.
 */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState<number[]>([])
  const [hydrated, setHydrated] = useState(false)

  useEffect(() => {
    // Reading persisted state on mount is the SSR-safe pattern: render empty so
    // server and client agree, then fill in.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      const parsed: unknown = raw ? JSON.parse(raw) : []
      if (Array.isArray(parsed)) setIds(parsed.filter((id): id is number => typeof id === 'number'))
    } catch {
      // Corrupted or unavailable storage — start empty rather than throw.
    }
    setHydrated(true)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  useEffect(() => {
    if (!hydrated) return // don't overwrite saved ids with the initial empty array
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(ids))
    } catch {
      // Storage full or blocked; the list simply won't survive a reload.
    }
  }, [ids, hydrated])

  const has = useCallback((productId: number) => ids.includes(productId), [ids])

  const toggle = useCallback((productId: number) => {
    setIds((prev) =>
      prev.includes(productId) ? prev.filter((id) => id !== productId) : [...prev, productId],
    )
  }, [])

  const remove = useCallback((productId: number) => {
    setIds((prev) => prev.filter((id) => id !== productId))
  }, [])

  const keepOnly = useCallback((productIds: number[]) => {
    const live = new Set(productIds)
    setIds((prev) => (prev.every((id) => live.has(id)) ? prev : prev.filter((id) => live.has(id))))
  }, [])

  const value = useMemo<WishlistContextValue>(
    () => ({ ids, count: ids.length, hydrated, has, toggle, remove, keepOnly }),
    [ids, hydrated, has, toggle, remove, keepOnly],
  )

  return <WishlistContext.Provider value={value}>{children}</WishlistContext.Provider>
}

export function useWishlist(): WishlistContextValue {
  const context = useContext(WishlistContext)
  if (!context) throw new Error('useWishlist must be used within a WishlistProvider')
  return context
}
