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

          {/* The wording is fixed — it is a credit, not copy — while where it
              points comes from Site Settings. Clearing that field leaves the
              same sentence as plain text: losing the destination should not
              lose the signature. */}
          {/* `lang="en"` because the wording is fixed English in both locales.
              It earns its keep twice: a screen reader on the Arabic page reads
              it with an English voice, and the RTL rule that flattens
              `uppercase` for Arabic script leaves it alone (see styles.css). */}
          <p lang="en" className="text-xs tracking-[0.18em] text-smoke/50 uppercase">
            Built By <CreditName href={site.creditUrl} />
          </p>
        </div>
      </div>
    </footer>
  )
}

/** Fixed. The name is a credit, not editable copy. */
const CREDIT_NAME = 'Ahmed Mesalamy'

/**
 * The name in the footer credit, linked when Site Settings has somewhere to
 * point it and plain text when it does not.
 *
 * Set against the small uppercase preamble it follows: the display serif in
 * italic at a larger size, in normal case, so the name reads as a hand rather
 * than as more of the label in front of it. That contrast is the effect — no colour
 * beyond the whitesmoke the footer already uses.
 *
 * The lit state is a sheen that travels across the letters rather than a rule
 * drawn under them. The text is painted by a gradient through `bg-clip-text`,
 * and hovering slides that gradient, so the highlight passes along the name and
 * settles bright. `forced-colors` puts the colour back for High Contrast mode,
 * where a clipped background paints nothing and the name would otherwise be
 * invisible.
 */
function CreditName({ href }: { href: string | null }) {
  // Whitesmoke spelled out rather than referenced through the theme: a colour
  // function that fails to resolve inside an arbitrary value yields no gradient
  // at all, and with the fill already transparent for `bg-clip-text` the name
  // then paints nothing and vanishes. Literal channels cannot fail that way.
  const sheen =
    'bg-[linear-gradient(105deg,rgba(245,245,245,0.45)_0%,rgba(245,245,245,1)_45%,rgba(245,245,245,0.45)_75%)]'

  const shared = `font-serif text-sm normal-case italic tracking-normal ${sheen} bg-clip-text text-transparent bg-size-[260%_100%] forced-colors:bg-none forced-colors:text-smoke`

  if (!href) {
    // No destination: the same treatment, held at its resting position. It is
    // still the name, so it should still look like one.
    return <span className={`${shared} bg-position-[100%_0]`}>{CREDIT_NAME}</span>
  }

  return (
    <a
      href={href}
      target="_blank"
      // `noopener` so the opened tab cannot reach back through `window.opener`;
      // `noreferrer` so it is not told where it came from. Both are wanted
      // here, and neither implies the other.
      rel="noopener noreferrer"
      // The visible text is a name, which says nothing about where the link
      // goes. The name stays inside the announced label, so what a screen
      // reader hears still matches what is on screen.
      aria-label={`${CREDIT_NAME} — opens in a new tab`}
      className={`${shared} rounded-sm bg-position-[100%_0] transition-[background-position] duration-700 ease-out hover:bg-position-[0_0] focus-visible:bg-position-[0_0] focus-visible:ring-2 focus-visible:ring-smoke/70 focus-visible:outline-none`}
    >
      {CREDIT_NAME}
    </a>
  )
}
