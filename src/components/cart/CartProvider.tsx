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

import type { CartItem } from '@/lib/cart-types'

const STORAGE_KEY = 'elite-store-cart'

type CartContextValue = {
  items: CartItem[]
  count: number
  subtotal: number
  hydrated: boolean // false during SSR / first paint, true once localStorage has loaded
  addItem: (item: CartItem) => void
  removeItem: (lineId: string) => void
  updateQuantity: (lineId: string, quantity: number) => void
  clear: () => void
  /**
   * Replaces each line's snapshot with what the server says it is worth now,
   * dropping lines whose product or variant no longer exists. Returns the lines
   * that actually changed so the page can say what happened.
   */
  reconcile: (fresh: FreshLine[]) => ReconcileResult
}

/** One line as the server currently sees it. */
export type FreshLine =
  | { lineId: string; gone: true }
  | { lineId: string; gone: false; title: string; price: number; maxStock: number }

export type ReconcileResult = {
  removed: { title: string; size: string; color: string }[]
  repriced: { title: string; size: string; color: string; from: number; to: number }[]
  reduced: { title: string; size: string; color: string; available: number }[]
}

const CartContext = createContext<CartContextValue | null>(null)

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([])
  const [hydrated, setHydrated] = useState(false)

  // Load the saved cart once on mount. We start empty so the server and first
  // client render match (no hydration mismatch), then fill from localStorage.
  useEffect(() => {
    // Hydrating from localStorage on mount necessarily sets state from an
    // external source — the SSR-safe pattern (start empty, then load) requires it.
    /* eslint-disable react-hooks/set-state-in-effect */
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      if (raw) setItems(JSON.parse(raw) as CartItem[])
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true)
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [])

  // Persist on every change, but only after we've loaded (so we don't overwrite
  // the saved cart with the initial empty array).
  useEffect(() => {
    if (hydrated) localStorage.setItem(STORAGE_KEY, JSON.stringify(items))
  }, [items, hydrated])

  // Every updater below goes through the functional form of setItems, so none of
  // them close over `items` and all four keep a stable identity for the life of
  // the provider. That matters twice over: consumers can list them in effect
  // dependencies honestly, and the memoised context value stays referentially
  // equal so a re-render here doesn't cascade into every component using useCart.
  const addItem = useCallback((item: CartItem) => {
    setItems((prev) => {
      const existing = prev.find((line) => line.lineId === item.lineId)
      if (existing) {
        // Same variant already in the bag → bump quantity, capped at stock.
        const quantity = Math.min(existing.quantity + item.quantity, item.maxStock)
        return prev.map((line) =>
          line.lineId === item.lineId ? { ...line, quantity, maxStock: item.maxStock } : line,
        )
      }
      return [...prev, { ...item, quantity: Math.min(item.quantity, item.maxStock) }]
    })
  }, [])

  const removeItem = useCallback((lineId: string) => {
    setItems((prev) => prev.filter((line) => line.lineId !== lineId))
  }, [])

  const updateQuantity = useCallback((lineId: string, quantity: number) => {
    setItems((prev) =>
      prev.map((line) =>
        line.lineId === lineId
          ? { ...line, quantity: Math.max(1, Math.min(quantity, line.maxStock)) }
          : line,
      ),
    )
  }, [])

  const clear = useCallback(() => {
    setItems([])
  }, [])

  // Computed against the current items and applied in one pass, so a bag with
  // three stale lines re-renders once rather than three times.
  const reconcile = useCallback((fresh: FreshLine[]): ReconcileResult => {
    const byLineId = new Map(fresh.map((line) => [line.lineId, line]))
    const result: ReconcileResult = { removed: [], repriced: [], reduced: [] }

    setItems((prev) => {
      const next: CartItem[] = []
      for (const item of prev) {
        const update = byLineId.get(item.lineId)
        // A line the server said nothing about keeps its snapshot untouched.
        if (!update) {
          next.push(item)
          continue
        }
        if (update.gone || update.maxStock < 1) {
          result.removed.push({ title: item.title, size: item.size, color: item.color })
          continue
        }
        if (update.price !== item.price) {
          result.repriced.push({
            title: update.title,
            size: item.size,
            color: item.color,
            from: item.price,
            to: update.price,
          })
        }
        const quantity = Math.min(item.quantity, update.maxStock)
        if (quantity < item.quantity) {
          result.reduced.push({
            title: update.title,
            size: item.size,
            color: item.color,
            available: update.maxStock,
          })
        }
        next.push({
          ...item,
          title: update.title,
          price: update.price,
          maxStock: update.maxStock,
          quantity,
        })
      }
      return next
    })

    return result
  }, [])

  const count = useMemo(() => items.reduce((sum, line) => sum + line.quantity, 0), [items])
  const subtotal = useMemo(
    () => items.reduce((sum, line) => sum + line.price * line.quantity, 0),
    [items],
  )

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count,
      subtotal,
      hydrated,
      addItem,
      removeItem,
      updateQuantity,
      clear,
      reconcile,
    }),
    [items, count, subtotal, hydrated, addItem, removeItem, updateQuantity, clear, reconcile],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within a CartProvider')
  return context
}
