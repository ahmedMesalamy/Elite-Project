import Link from 'next/link'

import { BagLink } from '@/components/cart/BagLink'
import { LanguageSwitcher } from '@/components/i18n/LanguageSwitcher'
import { type Locale, getDictionary, withLocale } from '@/i18n'
import { getCurrentCustomer } from '@/lib/auth'

export async function SiteHeader({ lang }: { lang: Locale }) {
  const customer = await getCurrentCustomer()
  const dict = getDictionary(lang)
  const href = (path?: string) => withLocale(lang, path)

  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/85 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <Link href={href()} className="font-serif text-2xl leading-none tracking-tight text-stone-900">
          {dict.common.brand}
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href={href()} className="text-stone-600 transition-colors hover:text-stone-900">
            {dict.nav.shop}
          </Link>
          <Link
            href={href(customer ? '/account' : '/account/login')}
            className="text-stone-600 transition-colors hover:text-stone-900"
          >
            {customer ? dict.nav.account : dict.nav.signIn}
          </Link>
          <BagLink />
          <LanguageSwitcher />
        </nav>
      </div>
    </header>
  )
}
