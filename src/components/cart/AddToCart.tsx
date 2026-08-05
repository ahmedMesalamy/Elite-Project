'use client'

import Link from 'next/link'
import { useState } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'
import { colorLabel, colorToHex } from '@/lib/colors'
import { type CartImage, makeLineId } from '@/lib/cart-types'

import { useCart } from './CartProvider'

type Variant = { size: string; color: string; stock: number }

type Props = {
  productId: number
  slug: string
  title: string
  price: number
  image: CartImage | null
  variants: Variant[]
  sizes: string[]
  colors: string[]
}

export function AddToCart({
  productId,
  slug,
  title,
  price,
  image,
  variants,
  sizes,
  colors,
}: Props) {
  const { addItem } = useCart()
  const { dict, locale, href } = useI18n()
  const [size, setSize] = useState<string | null>(null)
  const [color, setColor] = useState<string | null>(null)
  const [added, setAdded] = useState(false)

  // The exact variant for the current size+color, if one exists.
  const selected =
    size && color ? (variants.find((v) => v.size === size && v.color === color) ?? null) : null
  const canAdd = Boolean(selected && selected.stock > 0)

  // Enable a size only if some in-stock variant has it (given any chosen color).
  const sizeAvailable = (s: string) =>
    variants.some((v) => v.size === s && v.stock > 0 && (!color || v.color === color))
  const colorAvailable = (c: string) =>
    variants.some((v) => v.color === c && v.stock > 0 && (!size || v.size === size))

  // Note: incompatible combinations can't be selected — sizeAvailable/colorAvailable
  // disable options that don't pair with the current selection — so no effect is
  // needed to "clean up" invalid state. Handlers just reset the "added" message.
  function pickSize(next: string | null) {
    setSize(next)
    setAdded(false)
  }
  function pickColor(next: string | null) {
    setColor(next)
    setAdded(false)
  }

  if (variants.length === 0) {
    return (
      <p className="mt-8 text-sm text-stone-500 dark:text-antique">{dict.product.noVariants}</p>
    )
  }

  function handleAdd() {
    if (!selected || !size || !color) return
    addItem({
      lineId: makeLineId(productId, size, color),
      productId,
      slug,
      title,
      price,
      image,
      // `color` is stored canonically (English) so the line id, the checkout
      // payload and Stripe all agree regardless of the display language.
      size,
      color,
      quantity: 1,
      maxStock: selected.stock,
    })
    setAdded(true)
  }

  return (
    <div>
      {sizes.length > 0 && (
        <div className="mt-8">
          <h2 className="text-xs font-medium tracking-wide text-stone-500 uppercase dark:text-antique">
            {dict.product.size}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {sizes.map((s) => {
              const disabled = !sizeAvailable(s)
              const active = size === s
              return (
                <button
                  key={s}
                  type="button"
                  disabled={disabled}
                  onClick={() => pickSize(active ? null : s)}
                  data-bidi="isolate"
                  className={`flex h-11 min-w-11 items-center justify-center rounded-sm border px-3 text-sm uppercase transition sm:h-10 sm:min-w-10 ${
                    active
                      ? 'border-stone-900 bg-stone-900 text-white dark:border-stone-100 dark:bg-stone-100 dark:text-stone-900'
                      : 'border-stone-300 text-stone-800 hover:border-stone-900 dark:border-stone-500 dark:text-stone-200 dark:hover:border-stone-200'
                  } ${disabled ? 'cursor-not-allowed text-stone-300 line-through hover:border-stone-300 dark:text-stone-600 dark:hover:border-stone-500' : ''}`}
                >
                  {s}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {colors.length > 0 && (
        <div className="mt-6">
          <h2 className="text-xs font-medium tracking-wide text-stone-500 uppercase dark:text-antique">
            {dict.product.color}
          </h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {colors.map((c) => {
              const disabled = !colorAvailable(c)
              const active = color === c
              return (
                <button
                  key={c}
                  type="button"
                  disabled={disabled}
                  onClick={() => pickColor(active ? null : c)}
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-3 text-sm transition sm:min-h-10 ${
                    active
                      ? 'border-stone-900 text-stone-900 dark:border-stone-100 dark:text-stone-100'
                      : 'border-stone-200 text-stone-700 hover:border-stone-400 dark:border-stone-500 dark:text-stone-300 dark:hover:border-stone-300'
                  } ${disabled ? 'cursor-not-allowed opacity-40' : ''}`}
                >
                  <span
                    className="h-3.5 w-3.5 rounded-full ring-1 ring-stone-300/60 dark:ring-stone-500/60"
                    style={{ backgroundColor: colorToHex(c) }}
                  />
                  {colorLabel(c, locale)}
                </button>
              )
            })}
          </div>
        </div>
      )}

      {/* Contextual hint about the current selection. */}
      {size && color && !canAdd && (
        <p className="mt-6 text-sm text-amber-700 dark:text-amber-400">
          {dict.product.soldOutCombo}
        </p>
      )}
      {canAdd && selected && selected.stock <= 5 && (
        <p className="mt-6 text-sm text-stone-500 dark:text-antique">
          {dict.product.lowStock(selected.stock)}
        </p>
      )}

      <button
        type="button"
        onClick={handleAdd}
        disabled={!canAdd}
        className="mt-8 w-full rounded-sm bg-stone-900 px-6 py-4 text-sm font-medium tracking-wide text-white uppercase transition enabled:hover:bg-stone-800 disabled:cursor-not-allowed disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900 dark:enabled:hover:bg-white"
      >
        {!size || !color
          ? dict.product.selectOptions
          : canAdd
            ? dict.product.addToBag
            : dict.product.soldOut}
      </button>

      {added && (
        <p className="mt-4 text-center text-sm text-stone-600 dark:text-antique">
          {dict.product.addedToBag} ·{' '}
          <Link
            href={href('/cart')}
            className="underline underline-offset-4 hover:text-stone-900 dark:hover:text-stone-100"
          >
            {dict.product.viewBag}
          </Link>
        </p>
      )}
    </div>
  )
}
