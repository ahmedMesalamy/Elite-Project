import Link from 'next/link'

import { type Locale, getDictionary, withLocale } from '@/i18n'
import { getSiteContent } from '@/lib/site-settings'

export async function SiteFooter({ lang }: { lang: Locale }) {
  const dict = getDictionary(lang)
  const site = await getSiteContent(lang)

  return (
    <footer className="mt-24 border-t border-stone-200 dark:border-stone-800">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="font-serif text-xl text-stone-900 dark:text-stone-100">{site.brand}</p>
            <p className="mt-2 max-w-xs text-sm text-stone-500 dark:text-antique">
              {site.footerTagline}
            </p>
          </div>
          <nav className="flex gap-12 text-sm text-stone-600 dark:text-antique">
            <Link
              href={withLocale(lang)}
              className="transition-colors hover:text-stone-900 dark:hover:text-stone-100"
            >
              {dict.footer.shopAll}
            </Link>
          </nav>
        </div>
        <p className="mt-10 text-xs text-stone-400 dark:text-antique">
          {dict.footer.rights(new Date().getFullYear(), site.brand)}
        </p>
      </div>
    </footer>
  )
}
