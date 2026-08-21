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
import type { HeaderLayout } from '@/lib/layout'
import { getSiteContent } from '@/lib/site-settings'

/**
 * The bar at the top of every page, in whichever of three arrangements Site
 * Settings asks for.
 *
 * The pieces are built once below and composed three ways, rather than three
 * headers each with their own copy of the wordmark and the nav. There is real
 * behaviour in those pieces — an account panel, a bag count, a menu that opens
 * — and duplicating them is how one arrangement quietly ends up a version
 * behind the others.
 *
 * What does not change between arrangements: search is always reachable without
 * a tap, the bag is always visible on a phone, and the rest always folds into
 * the menu below `md`. Those are not style choices — the header is the widest
 * thing on the page, and a phone cannot hold the full row in either language.
 */
export async function SiteHeader({ lang, layout }: { lang: Locale; layout: HeaderLayout }) {
  const customer = await getCurrentCustomer()
  const dict = getDictionary(lang)
  const site = await getSiteContent(lang)
  const href = (path?: string) => withLocale(lang, path)

  const accountHref = href(customer ? '/account' : '/account/login')
  const accountLabel = customer ? dict.nav.account : dict.nav.signIn

  {
    /* `min-h-11` costs no header height — the menu button already sets the row
       to 44px — and turns the wordmark into a full-height home link rather than
       a 24px sliver of text. */
  }
  const logo = (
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
  )

  {
    /* Tablet and up: every destination in the bar. This row wants about 420px
       in English and 490px in Arabic, so no phone can hold it — it was
       overflowing by 18px at 390 and by 63px in Arabic, and since the header is
       the widest thing on the page that gave *every* page a horizontal
       scrollbar. It collapses below `md`. */
  }
  const nav = (
    <nav className="hidden shrink-0 items-center gap-2 text-sm md:flex lg:gap-3">
      <Link
        href={href()}
        className="px-1 text-stone-600 transition-colors hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100"
      >
        {dict.nav.shop}
      </Link>
      {/* Not a NavIconLink: this one opens a panel rather than naming itself,
          so the panel is the label. */}
      <AccountMenu lang={lang} customer={customer} />
      <WishlistLink />
      <BagLink />
      <LanguageSwitcher />
      <ThemeToggle />
    </nav>
  )

  {
    /* Phones: the bag stays out in the open — it is the one header link with a
       running total the shopper is tracking — and the rest folds into the
       menu. */
  }
  const phoneControls = (
    <div className="flex shrink-0 items-center gap-1 md:hidden">
      <BagLink />
      <MobileNav accountHref={accountHref} accountLabel={accountLabel} />
    </div>
  )

  return (
    // `relative` anchors the mobile menu panel, which drops out of the bottom
    // edge of this bar. The stacking context has to sit above the panel's own
    // backdrop, hence z-30 rather than the z-20 it needed when it was only
    // competing with the page.
    <header className="sticky top-0 z-30 border-b border-stone-200 bg-background/85 backdrop-blur dark:border-line">
      <div className="site-container relative py-3 sm:py-4">
        {layout === 'centered' ? (
          <>
            {/* A masthead: the wordmark alone on the top line, with everything
                else beneath it. The empty first column is what keeps the logo
                optically centred — without it the phone controls on the end
                would push it off-centre by their own width, and the wordmark
                being visibly not-centred is the one thing this arrangement
                cannot afford. */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
              <div aria-hidden />
              <div className="flex justify-center">{logo}</div>
              <div className="flex justify-end">{phoneControls}</div>
            </div>
            <div className="mt-3 hidden items-center justify-center gap-4 md:flex lg:gap-6">
              {/* Capped rather than greedy: a full-width field under a centred
                  wordmark reads as a form, not as a shop. */}
              <SearchBar className="min-w-0 max-w-md flex-1" />
              {nav}
            </div>
            <SearchBar className="mt-3 md:hidden" />
          </>
        ) : layout === 'stacked' ? (
          <>
            {/* Wordmark and destinations on one line, search given a row of its
                own at every width. What a shop with a wide logo or a long name
                needs: the inline arrangement below squeezes search into
                whatever is left between the two, and past a point there is not
                enough left to type in. */}
            <div className="flex items-center justify-between gap-3 lg:gap-6">
              {logo}
              {nav}
              {phoneControls}
            </div>
            <SearchBar className="mt-3" />
          </>
        ) : (
          <>
            {/* The catalogue arrangement, and the one the shop shipped with:
                search takes the slack between the wordmark and the controls,
                the way a catalogue's search usually does. Below `md` there is
                no slack to take, so it drops to its own row underneath. */}
            <div className="flex items-center justify-between gap-3 lg:gap-6">
              {logo}
              <SearchBar className="hidden min-w-0 flex-1 md:block" />
              {nav}
              {phoneControls}
            </div>
            {/* The phone's search row. Kept in the header rather than in the
                menu so it is visible without a tap — on a shop, search is the
                fastest route to a product and hiding it behind the hamburger
                buries it. */}
            <SearchBar className="mt-3 md:hidden" />
          </>
        )}
      </div>
    </header>
  )
}
