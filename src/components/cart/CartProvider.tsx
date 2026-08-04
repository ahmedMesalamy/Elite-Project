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

  const count = useMemo(() => items.reduce((sum, line) => sum + line.quantity, 0), [items])
  const subtotal = useMemo(
    () => items.reduce((sum, line) => sum + line.price * line.quantity, 0),
    [items],
  )

  const value = useMemo<CartContextValue>(
    () => ({ items, count, subtotal, hydrated, addItem, removeItem, updateQuantity, clear }),
    [items, count, subtotal, hydrated, addItem, removeItem, updateQuantity, clear],
  )

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext)
  if (!context) throw new Error('useCart must be used within a CartProvider')
  return context
}
