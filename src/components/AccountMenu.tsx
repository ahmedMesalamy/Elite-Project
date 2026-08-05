import Link from 'next/link'
import type { SVGProps } from 'react'

import { LogoutButton } from '@/components/account/LogoutButton'
import { type Locale, getDictionary, withLocale } from '@/i18n'

/**
 * The account icon, with a panel that opens under it.
 *
 * Built from `group-hover` and `group-focus-within` rather than state, so it
 * ships no JavaScript of its own and works on the server's first byte. That
 * also means it cannot get stuck open, and a keyboard reaches it the same way a
 * mouse does: focusing the icon opens the panel, and focus moving into the
 * panel keeps it open, because both the trigger and the panel live inside the
 * `group`.
 *
 * The icon stays a real link to the account page. That is the whole fallback
 * story for touch: a tablet showing this bar has no hover, so a tap simply
 * navigates — the panel is an accelerator for pointer and keyboard users, never
 * the only way through. It is rendered inside the `md`-and-up nav, so phones
 * get the menu panel's account row instead.
 */
export function AccountMenu({
  lang,
  customer,
}: {
  lang: Locale
  /** Null when signed out — decides which half of the panel is shown. */
  customer: { email: string; firstName?: string | null } | null
}) {
  const dict = getDictionary(lang)
  const href = (path?: string) => withLocale(lang, path)
  const label = customer ? dict.nav.account : dict.nav.signIn

  const buttonClass =
    'block w-full rounded-sm bg-stone-900 px-4 py-2.5 text-center text-xs font-medium tracking-wide text-white uppercase transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white'

  return (
    <div className="group relative">
      <Link
        href={customer ? href('/account') : href('/account/login')}
        aria-label={label}
        className="inline-flex h-11 w-11 items-center justify-center rounded-full text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900 focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none md:h-8 md:w-8 dark:text-antique dark:hover:bg-stone-800 dark:hover:text-stone-100 dark:focus-visible:ring-stone-500"
      >
        <UserIcon />
      </Link>

      {/* The wrapper starts flush against the trigger and holds the gap as
          padding, so the cursor never crosses dead space on its way down —
          a margin here would drop the hover and snap the panel shut. */}
      <div className="invisible absolute inset-e-0 top-full z-20 pt-2 opacity-0 transition-opacity group-focus-within:visible group-focus-within:opacity-100 group-hover:visible group-hover:opacity-100">
        <div className="w-64 rounded-sm border border-stone-200 bg-white p-4 shadow-lg dark:border-stone-800 dark:bg-stone-950">
          <p className="flex items-center gap-2 text-sm font-medium text-stone-900 dark:text-stone-100">
            <UserIcon />
            {dict.account.heading}
          </p>

          {customer ? (
            <>
              <p className="mt-1 truncate text-xs text-stone-500 dark:text-antique">
                {dict.account.signedInAs} <span dir="ltr">{customer.email}</span>
              </p>
              <Link href={href('/account')} className={`mt-4 ${buttonClass}`}>
                {dict.account.orderHistory}
              </Link>
              <div className="mt-3 text-center">
                <LogoutButton />
              </div>
            </>
          ) : (
            <>
              <Link href={href('/account/login')} className={`mt-4 ${buttonClass}`}>
                {dict.account.signInTitle}
              </Link>
              <p className="mt-3 text-center text-xs text-stone-500 dark:text-antique">
                {dict.account.newHere}{' '}
                <Link
                  href={href('/account/register')}
                  className="underline underline-offset-4 hover:text-stone-900 dark:hover:text-stone-100"
                >
                  {dict.account.createOne}
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

function UserIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0" />
    </svg>
  )
}
