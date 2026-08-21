'use client'

import Link from 'next/link'

import { useI18n } from '@/components/i18n/I18nProvider'

// A Client Component so it can read the active locale from context: Next.js
// renders not-found.tsx without route params, so there is no `lang` to receive
// as a prop, but the <I18nProvider> from the layout above still applies.
export default function NotFound() {
  const { dict, href } = useI18n()

  return (
    <div className="py-24 text-center">
      <h1 className="font-serif text-4xl text-stone-900 dark:text-stone-50">
        {dict.meta.notFound}
      </h1>
      <Link
        href={href()}
        className="mt-8 inline-block rounded-control bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition hover:bg-stone-800 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
      >
        {dict.common.continueShopping}
      </Link>
    </div>
  )
}
