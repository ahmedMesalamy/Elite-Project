'use client'

import Link from 'next/link'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useId, useRef, useState, type SVGProps } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { ThemeToggle } from '@/components/theme/ThemeToggle'
import { BagLink } from '@/components/cart/BagLink'
import { WishlistLink } from '@/components/wishlist/WishlistLink'

/**
 * The phone and small-tablet header menu.
 *
 * Below `md` the header has room for the wordmark and about two controls; the
 * six it used to show overflowed the viewport, and because the header is the
 * widest thing on the page that gave *every* page a horizontal scrollbar. So
 * everything except the bag folds into this button.
 *
 * The panel is a real dialog in behaviour if not in element: it traps nothing
 * (there is little to trap) but it closes on Escape, on a tap outside, and on
 * navigation, and it locks the page behind it so the body doesn't scroll under
 * the shopper's finger. Focus moves into the panel on open and returns to the
 * button on close, so keyboard and screen-reader users don't get dropped at the
 * top of the document.
 */
export function MobileNav({
  accountHref,
  accountLabel,
}: {
  /** Resolved on the server — the destination depends on whether we're signed in. */
  accountHref: string
  accountLabel: string
}) {
  const { dict, href } = useI18n()
  const panelId = useId()
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  // Which route the panel was opened on. Both the path and the query matter —
  // a language switch changes only the path, a filter link only the query.
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const route = `${pathname}?${searchParams.toString()}`

  // "Open" is stored against the route it was opened on, so navigating closes
  // the panel by making the stored route stale rather than by resetting state
  // from an effect. The links below are client-side <Link>s — without this the
  // panel would sit open over the page the shopper just asked for — and this
  // way the back button closes it too, which an effect keyed on the route
  // would also do but only after an extra render.
  const [opened, setOpened] = useState({ open: false, route })
  const open = opened.open && opened.route === route
  const setOpen = (value: boolean) => setOpened({ open: value, route })

  // Escape closes, from anywhere — the shopper may have tabbed out of the panel.
  useEffect(() => {
    if (!open) return
    function onKeyDown(event: KeyboardEvent) {
      // The updater form keeps this effect free of the route it was opened on,
      // so a query change doesn't tear down and re-add the listener.
      if (event.key === 'Escape') setOpened((previous) => ({ ...previous, open: false }))
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

  // Hold the page still while the panel is over it. Restoring the previous
  // value rather than clearing it keeps this safe if anything else ever locks
  // scrolling at the same time.
  useEffect(() => {
    if (!open) return
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previous
    }
  }, [open])

  // Move focus into the panel on open, and back to the button on close — but
  // only when the panel itself held focus, so closing by navigation doesn't
  // yank focus back from the new page.
  useEffect(() => {
    if (open) {
      panelRef.current?.querySelector<HTMLElement>('a, button')?.focus()
      return
    }
    if (panelRef.current?.contains(document.activeElement)) buttonRef.current?.focus()
  }, [open])

  const rowClass =
    'flex min-h-11 items-center rounded-sm px-3 text-base text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900 dark:text-antique dark:hover:bg-stone-800 dark:hover:text-stone-100'

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? dict.nav.closeMenu : dict.nav.openMenu}
        className="-me-1 inline-flex h-11 w-11 items-center justify-center rounded-sm text-stone-700 transition-colors hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none md:hidden dark:text-antique dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:ring-stone-500"
      >
        {open ? <CloseIcon /> : <MenuIcon />}
      </button>

      {/* Backdrop, starting below the header bar so the wordmark and the close
          button stay lit above the dimmed page.

          Positioned `absolute` against the header row rather than `fixed`: for
          a fixed box the containing block is the viewport, so `top-full` would
          resolve to 100% *of the viewport* and drop the whole backdrop off the
          bottom of the screen. A viewport-tall box hanging off the header is
          the equivalent that actually lands where it looks like it should — and
          the body is locked while it is open, so the overhang scrolls nothing. */}
      {open && (
        <div
          aria-hidden
          onClick={() => setOpen(false)}
          className="absolute inset-x-0 top-full z-10 h-dvh bg-stone-950/30 md:hidden dark:bg-stone-950/60"
        />
      )}

      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        className="absolute inset-x-0 top-full z-20 max-h-[calc(100dvh-100%)] overflow-y-auto border-b border-stone-200 bg-white px-4 pt-2 pb-4 shadow-lg sm:px-6 md:hidden dark:border-stone-800 dark:bg-stone-950"
      >
        <nav className="flex flex-col gap-0.5" aria-label={dict.nav.menu}>
          <Link href={href()} className={rowClass}>
            {dict.nav.shop}
          </Link>
          <Link href={accountHref} className={rowClass}>
            {accountLabel}
          </Link>
          <WishlistLink variant="text" className={rowClass} />
          <BagLink variant="text" className={rowClass} />
        </nav>

        <div className="mt-3 flex items-center justify-between gap-4 border-t border-stone-200 px-1 pt-4 dark:border-stone-800">
          {/* Spelled out here rather than as the header's two-letter chip —
              this panel has the width, and a menu row reads better as a word. */}
          <LanguageSwitcher variant="name" />
          <ThemeToggle />
        </div>
      </div>
    </>
  )
}

const iconProps: SVGProps<SVGSVGElement> = {
  width: 22,
  height: 22,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

function MenuIcon() {
  return (
    <svg {...iconProps}>
      <path d="M3 6h18M3 12h18M3 18h18" />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg {...iconProps}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}
