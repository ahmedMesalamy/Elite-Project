import Link from 'next/link'
import type { SVGProps } from 'react'

import { MobileNav } from '@/components/MobileNav'
import { NavIconLink } from '@/components/NavIconLink'
import { SiteLogo } from '@/components/SiteLogo'
import { BagLink } from '@/components/cart/BagLink'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { ThemeToggle } from '@/components/theme/ThemeToggle'
import { WishlistLink } from '@/components/wishlist/WishlistLink'
import { type Locale, getDictionary, withLocale } from '@/i18n'
import { getCurrentCustomer } from '@/lib/auth'
import { getSiteContent } from '@/lib/site-settings'

export async function SiteHeader({ lang }: { lang: Locale }) {
  const customer = await getCurrentCustomer()
  const dict = getDictionary(lang)
  const site = await getSiteContent(lang)
  const href = (path?: string) => withLocale(lang, path)

  const accountHref = href(customer ? '/account' : '/account/login')
  const accountLabel = customer ? dict.nav.account : dict.nav.signIn

  return (
    // `relative` anchors the mobile menu panel, which drops out of the bottom
    // edge of this bar. The stacking context has to sit above the panel's own
    // backdrop, hence z-30 rather than the z-20 it needed when it was only
    // competing with the page.
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/85 backdrop-blur dark:border-stone-800 dark:bg-stone-950/85">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
        {/* `min-h-11` costs no header height — the menu button already sets the
            row to 44px — and turns the wordmark into a full-height home link
            rather than a 24px sliver of text. */}
        <Link
          href={href()}
          className="flex min-h-11 items-center md:min-h-0"
          aria-label={site.brand}
        >
          <SiteLogo logo={site.logo} brand={site.brand} size="header" priority />
        </Link>

        {/* Tablet and up: every destination in the bar. This row wants about
            420px in English and 490px in Arabic, so no phone can hold it — it
            was overflowing by 18px at 390 and by 63px in Arabic, and since the
            header is the widest thing on the page that gave *every* page a
            horizontal scrollbar. It would technically fit from ~525px, but the
            fit is tight at that width in Arabic, so it collapses below `md`. */}
        <nav className="hidden items-center gap-4 text-sm md:flex lg:gap-6">
          <Link
            href={href()}
            className="text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
          >
            {dict.nav.shop}
          </Link>
          {/* The label still names the state — "Account" once signed in,
              "Sign in" before — so hovering the same icon says which one. */}
          <NavIconLink href={accountHref} label={accountLabel} icon={<UserIcon />} />
          <WishlistLink />
          <BagLink />
          <LanguageSwitcher />
          <ThemeToggle />
        </nav>

        {/* Phones: the bag stays out in the open — it is the one header link
            with a running total the shopper is tracking — and the rest folds
            into the menu. */}
        <div className="flex items-center gap-1 md:hidden">
          <BagLink />
          <MobileNav accountHref={accountHref} accountLabel={accountLabel} />
        </div>
      </div>
    </header>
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
