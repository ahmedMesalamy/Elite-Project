import Link from 'next/link'

import { SiteLogo } from '@/components/SiteLogo'
import { SocialLinks } from '@/components/SocialLinks'
import { type Locale, getDictionary, withLocale } from '@/i18n'
import { getSiteContent } from '@/lib/site-settings'

export async function SiteFooter({ lang }: { lang: Locale }) {
  const dict = getDictionary(lang)
  const site = await getSiteContent(lang)

  return (
    // Dark in both themes, like the announcement bar at the top of the page.
    // That is what makes it read as a foot rather than as more page: against a
    // tinted light background a pale footer just trailed off, and bookending
    // the site with the same near-black closes it.
    // A step darker than the page in the dark theme, plus a lit top edge —
    // when both were stone-950 the footer had no visible boundary and the page
    // simply ran out of colour. In the light theme the near-black is contrast
    // enough on its own and the border is invisible against it.
    <footer className="mt-20 border-t border-line bg-footer text-stone-100 sm:mt-24">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-8 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex flex-col items-start">
            {/* The wordmark falls back to plain text styled for a light page,
                so on a dark ground it has to be told where it is. */}
            <div className="[&_span]:text-stone-50">
              <SiteLogo
                logo={site.logo}
                brand={site.brand}
                size="footer"
                withBrandName={site.showBrandNameWithLogo}
              />
            </div>
            {/* Whitesmoke rather than a grey: the footer is dark in both
                themes, so these two lines are always reading against black and
                a mid-grey left them murkier than they needed to be. */}
            <p className="mt-3 max-w-xs text-sm text-smoke">{site.footerTagline}</p>
          </div>

          <div className="flex flex-col items-start gap-4 sm:items-end">
            <nav className="flex flex-wrap gap-x-8 gap-y-1 text-sm text-stone-300">
              <Link
                href={withLocale(lang)}
                className="inline-flex min-h-11 items-center transition-colors hover:text-white sm:min-h-0"
              >
                {dict.footer.shopAll}
              </Link>
            </nav>
            {/* Negative inline-start margin pulls the 44px icon buttons' own
                padding back to the column edge, so the row lines up with the
                text above rather than looking indented by its hit areas. */}
            <div className="-ms-3 sm:ms-0 sm:-me-3">
              <SocialLinks links={site.social} label={dict.footer.followUs} />
            </div>
          </div>
        </div>

        {/* The bottom line holds two different claims, so they sit at opposite
            ends rather than stacked: the shop's copyright — editable in Site
            Settings — and the developer's signature, which is not. Logical
            `justify-between` puts the signature on the right in English and on
            the left in Arabic, opposite the copyright either way.

            Stacked below `sm`, where a phone has no room to put anything at
            opposite ends of anything. */}
        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p className="text-smoke">{site.footerCopyright}</p>

          {/* Set in the display serif rather than the body sans — it is a
              signature, and the same face the wordmark and the headlines use
              says so without needing to be any louder. Dimmed to 60% of the
              colour the footer already uses for secondary copy, so hovering
              restores it to full strength rather than changing it to
              something else. */}
          <a
            href="https://www.linkedin.com/in/ahmed-mesalamy/"
            target="_blank"
            // `noopener` so the opened tab cannot reach back through
            // `window.opener`; `noreferrer` so it is not told where it came
            // from. Both are wanted here, and neither implies the other.
            rel="noopener noreferrer"
            className="inline-block rounded-sm font-serif text-sm tracking-wide text-smoke/60 italic no-underline transition-colors hover:text-smoke hover:underline hover:underline-offset-4 focus-visible:text-smoke focus-visible:underline focus-visible:underline-offset-4 focus-visible:ring-2 focus-visible:ring-smoke/70 focus-visible:outline-none"
          >
            Built By Ahmed Mesalamy
          </a>
        </div>
      </div>
    </footer>
  )
}
