import Link from 'next/link'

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

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/85 backdrop-blur dark:border-stone-800 dark:bg-stone-950/85">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href={href()} className="flex items-center" aria-label={site.brand}>
          <SiteLogo logo={site.logo} brand={site.brand} size="header" priority />
        </Link>
        <nav className="flex items-center gap-4 text-sm sm:gap-6">
          <Link
            href={href()}
            className="text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
          >
            {dict.nav.shop}
          </Link>
          <Link
            href={href(customer ? '/account' : '/account/login')}
            className="text-stone-600 transition-colors hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
          >
            {customer ? dict.nav.account : dict.nav.signIn}
          </Link>
          <WishlistLink />
          <BagLink />
          <LanguageSwitcher />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
