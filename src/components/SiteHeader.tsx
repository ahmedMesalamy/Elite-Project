import Image from 'next/image'
import Link from 'next/link'

import { BagLink } from '@/components/cart/BagLink'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { ThemeToggle } from '@/components/theme/ThemeToggle'
import { type Locale, getDictionary, withLocale } from '@/i18n'
import { getCurrentCustomer } from '@/lib/auth'
import { getSiteContent } from '@/lib/site-settings'

// The logo is rendered at a fixed height and lets its width follow the image's
// own aspect ratio, so any reasonably shaped file uploaded in the admin panel
// sits correctly in the header without the editor having to resize it first.
const LOGO_HEIGHT = 32

export async function SiteHeader({ lang }: { lang: Locale }) {
  const customer = await getCurrentCustomer()
  const dict = getDictionary(lang)
  const site = await getSiteContent(lang)
  const href = (path?: string) => withLocale(lang, path)

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/85 backdrop-blur dark:border-stone-800 dark:bg-stone-950/85">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href={href()} className="flex items-center" aria-label={site.brand}>
          {site.logo ? (
            <Image
              src={site.logo.url}
              alt={site.logo.alt}
              // Payload records the intrinsic size on upload; the fallback ratio
              // only matters for formats it can't probe, such as SVG.
              width={site.logo.width ?? LOGO_HEIGHT * 4}
              height={site.logo.height ?? LOGO_HEIGHT}
              unoptimized={site.logo.isVector}
              priority
              className="h-8 w-auto object-contain"
            />
          ) : (
            <span className="font-serif text-2xl leading-none tracking-tight text-stone-900 dark:text-stone-100">
              {site.brand}
            </span>
          )}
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
          <BagLink />
          <LanguageSwitcher />
          <ThemeToggle />
        </nav>
      </div>
    </header>
  )
}
