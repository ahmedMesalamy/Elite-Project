import { type Locale, getDictionary } from '@/i18n'

export function AnnouncementBar({ lang }: { lang: Locale }) {
  const dict = getDictionary(lang)

  return (
    <div className="bg-stone-900 text-stone-100">
      <p className="mx-auto max-w-6xl px-4 py-2 text-center text-xs tracking-wide sm:px-6 lg:px-8">
        {dict.announcement}
      </p>
    </div>
  )
}
