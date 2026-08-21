import { PromoBanner } from '@/components/promo/PromoBanner'
import type { Locale } from '@/i18n'
import { getSiteContent } from '@/lib/site-settings'

/**
 * The shop's standing message, above everything else on the page.
 *
 * Rendered through the same component the offer banners use, in the same five
 * styles and five colours. That is worth more here than anywhere else: this
 * strip and the offer banners are stacked directly on top of one another, and
 * two adjacent bars built from two different vocabularies is how the top of a
 * site stops looking designed.
 *
 * It cannot be a popup, which is the one style the offers get and this does
 * not — a standing message that can be dismissed forever is not a standing
 * message. See `ANNOUNCEMENT_STYLES`.
 */
export async function AnnouncementBar({ lang }: { lang: Locale }) {
  const { announcement } = await getSiteContent(lang)

  // Switched off in Site Settings — render nothing at all rather than an empty
  // dark strip.
  if (!announcement) return null

  return (
    <PromoBanner
      message={announcement.message}
      style={announcement.style}
      accent={announcement.accent}
      // A sentence, not an offer: there is nothing for an icon to be of.
      kind="none"
    />
  )
}
