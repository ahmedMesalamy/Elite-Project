import type { Locale } from '@/i18n'
import { getSiteContent } from '@/lib/site-settings'

export async function AnnouncementBar({ lang }: { lang: Locale }) {
  const { announcement } = await getSiteContent(lang)

  // Switched off in Site Settings — render nothing at all rather than an empty
  // dark strip.
  if (!announcement) return null

  return (
    <div className="bg-stone-900 text-stone-100">
      <p className="mx-auto max-w-6xl px-4 py-2 text-center text-xs tracking-wide sm:px-6 lg:px-8">
        {announcement}
      </p>
    </div>
  )
}
