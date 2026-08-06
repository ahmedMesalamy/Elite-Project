import Link from 'next/link'

import { AccountMenu } from '@/components/AccountMenu'
import { MobileNav } from '@/components/MobileNav'
import { SearchBar } from '@/components/SearchBar'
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
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-background/85 backdrop-blur dark:border-line">
      <div className="relative mx-auto max-w-7xl px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
        <div className="flex items-center justify-between gap-3 lg:gap-6">
          {/* `min-h-11` costs no header height — the menu button already sets
              the row to 44px — and turns the wordmark into a full-height home
              link rather than a 24px sliver of text. */}
          <Link
            href={href()}
            className="flex min-h-11 shrink-0 items-center md:min-h-0"
            aria-label={site.brand}
          >
            <SiteLogo
              logo={site.logo}
              brand={site.brand}
              size="header"
              withBrandName={site.showBrandNameWithLogo}
              priority
            />
          </Link>

          {/* Search takes the slack between the wordmark and the controls, the
              way a catalogue's search usually does. Below `md` there is no
              slack to take, so it drops to its own row underneath. */}
          <SearchBar className="hidden min-w-0 flex-1 md:block" />

          {/* Tablet and up: every destination in the bar. This row wants about
              420px in English and 490px in Arabic, so no phone can hold it — it
              was overflowing by 18px at 390 and by 63px in Arabic, and since the
              header is the widest thing on the page that gave *every* page a
              horizontal scrollbar. It collapses below `md`. */}
          <nav className="hidden shrink-0 items-center gap-2 text-sm md:flex lg:gap-3">
            <Link
              href={href()}
              className="px-1 text-stone-600 transition-colors hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
            >
              {dict.nav.shop}
            </Link>
            {/* Not a NavIconLink: this one opens a panel rather than naming
                itself, so the panel is the label. */}
            <AccountMenu lang={lang} customer={customer} />
            <WishlistLink />
            <BagLink />
            <LanguageSwitcher />
            <ThemeToggle />
          </nav>

          {/* Phones: the bag stays out in the open — it is the one header link
              with a running total the shopper is tracking — and the rest folds
              into the menu. */}
          <div className="flex shrink-0 items-center gap-1 md:hidden">
            <BagLink />
            <MobileNav accountHref={accountHref} accountLabel={accountLabel} />
          </div>
        </div>

        {/* The phone's search row. Kept in the header rather than in the menu
            so it is visible without a tap — on a shop, search is the fastest
            route to a product and hiding it behind the hamburger buries it. */}
        <SearchBar className="mt-3 md:hidden" />
      </div>
    </header>
  )
}
