import { notFound } from 'next/navigation'

import { ContactForm } from '@/components/ContactForm'
import { getDictionary, toLocale, withLocale } from '@/i18n'
import { getSiteContent } from '@/lib/site-settings'

type Params = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Params) {
  const lang = toLocale((await params).lang)
  const site = await getSiteContent(lang)
  if (!site.contact.enabled) return { title: getDictionary(lang).meta.notFound }

  return {
    title: site.contact.heading,
    description: site.contact.intro,
    alternates: {
      canonical: withLocale(lang, '/contact'),
      languages: Object.fromEntries(
        (['en', 'ar'] as const).map((locale) => [locale, withLocale(locale, '/contact')]),
      ),
    },
  }
}

/**
 * The contact page: the ways to reach the shop, and a form for the shopper who
 * would rather write than call.
 *
 * The whole page is gated on Site Settings → Contact being switched on, and
 * `notFound()` rather than a redirect or an empty page: with the setting off
 * there is no contact page, and a URL that renders a bare heading is worse than
 * one that honestly says it does not exist.
 *
 * Everything on it is optional and independently so. A shop with a phone number
 * and no WhatsApp gets one tile; a shop with neither gets the form on its own,
 * centred, rather than a form pushed to one side by an empty column.
 */
export default async function ContactPage({ params }: Params) {
  const lang = toLocale((await params).lang)
  const dict = getDictionary(lang)
  const site = await getSiteContent(lang)

  if (!site.contact.enabled) notFound()

  const { phone, whatsapp } = site.contact
  const hasDirect = Boolean(phone || whatsapp)

  return (
    <div className="mx-auto max-w-4xl">
      <header>
        <h1 className="font-serif text-3xl text-stone-900 sm:text-4xl md:text-5xl dark:text-stone-50">
          {site.contact.heading}
        </h1>
        {site.contact.intro && (
          <p className="mt-3 max-w-prose text-stone-500 dark:text-smoke">{site.contact.intro}</p>
        )}
      </header>

      {hasDirect && (
        <div className="mt-8 grid gap-3 sm:mt-10 sm:grid-cols-2">
          {phone && (
            <DirectLink
              // `tel:` needs the number stripped to digits and a leading plus;
              // what is *shown* stays exactly as the shop typed it, spaces and
              // all, because that is the readable form.
              href={`tel:${phone.replace(/[^\d+]/g, '')}`}
              label={dict.contact.callUs}
              value={phone}
            />
          )}
          {whatsapp && (
            <DirectLink
              // wa.me takes digits only — no plus, no spaces, no dashes.
              href={`https://wa.me/${whatsapp.replace(/\D/g, '')}`}
              label={dict.contact.whatsapp}
              value={whatsapp}
              external
            />
          )}
        </div>
      )}

      <section className="mt-10 border-t border-stone-200 pt-8 sm:mt-14 sm:pt-10 dark:border-line">
        <h2 className="text-sm font-medium tracking-wide text-stone-500 uppercase dark:text-smoke">
          {dict.contact.formHeading}
        </h2>
        <div className="mt-6">
          <ContactForm lang={lang} />
        </div>
      </section>
    </div>
  )
}

/** One tappable way to reach the shop: what it is, and the number itself. */
function DirectLink({
  href,
  label,
  value,
  external,
}: {
  href: string
  label: string
  value: string
  external?: boolean
}) {
  return (
    <a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      className="block rounded-card border border-stone-200 px-5 py-4 transition-colors hover:border-stone-400 dark:border-line dark:hover:border-stone-500"
    >
      <span className="block text-xs tracking-[0.14em] text-stone-400 uppercase dark:text-stone-500">
        {label}
      </span>
      {/* `dir="ltr"` because a phone number reads left to right in both
          languages — without it the leading + lands on the wrong end on the
          Arabic page. */}
      <span dir="ltr" className="mt-1 block text-lg text-stone-900 dark:text-stone-50">
        {value}
      </span>
    </a>
  )
}
