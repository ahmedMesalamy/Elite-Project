import Link from 'next/link'
import type { ReactNode } from 'react'

import { SiteLogo } from '@/components/SiteLogo'
import { SocialLinks } from '@/components/SocialLinks'
import { type Locale, getDictionary, withLocale } from '@/i18n'
import type { FooterStyle } from '@/lib/layout'
import { getCategories } from '@/lib/queries'
import { getSiteContent } from '@/lib/site-settings'

/**
 * Whether the foot of the page is painted dark or left on the page's own
 * surface.
 *
 * This is one decision with consequences everywhere, which is why it is a
 * palette rather than a class on the `<footer>`: every line of text, every
 * link's hover, the wordmark fallback and the credit's sheen all have to know
 * which ground they are reading against. Setting the background alone is how a
 * light footer ends up with whitesmoke text on white.
 */
type FooterTone = {
  shell: string
  /** The wordmark falls back to plain text styled for a light page. */
  wordmark: string
  tagline: string
  link: string
  copyright: string
  creditLabel: string
  /**
   * The credit's clipped gradient, as a complete class string.
   *
   * Complete, and not assembled from channels, because Tailwind scans source
   * text for class names: a `bg-[linear-gradient(...${channels}...)]` built at
   * runtime is a class that exists nowhere in the stylesheet, and with the fill
   * already transparent for `bg-clip-text` the name would paint nothing and
   * vanish. Both variants are written out so both are seen.
   */
  sheen: string
}

const DARK: FooterTone = {
  // Dark in both themes, like the announcement bar at the top of the page.
  // That is what makes it read as a foot rather than as more page: against a
  // tinted light background a pale footer just trailed off, and bookending the
  // site with the same near-black closes it.
  // A step darker than the page in the dark theme, plus a lit top edge — when
  // both were stone-950 the footer had no visible boundary and the page simply
  // ran out of colour. In the light theme the near-black is contrast enough on
  // its own and the border is invisible against it.
  shell: 'border-t border-line bg-footer text-stone-100',
  wordmark: '[&_span]:text-stone-50',
  // Whitesmoke rather than a grey: this text is always reading against black,
  // and a mid-grey left it murkier than it needed to be.
  tagline: 'text-smoke',
  link: 'text-stone-300 hover:text-white',
  copyright: 'text-smoke',
  creditLabel: 'text-smoke/50',
  // Whitesmoke, spelled out in literal channels: a colour function that fails
  // to resolve inside an arbitrary value yields no gradient at all.
  sheen:
    'bg-[linear-gradient(105deg,rgba(245,245,245,0.45)_0%,rgba(245,245,245,1)_45%,rgba(245,245,245,0.45)_75%)] forced-colors:text-smoke',
}

const LIGHT: FooterTone = {
  // No colour block at all — the page surface carried to the bottom and closed
  // with a rule. For a shop whose palette a black band would fight with.
  shell: 'border-t border-stone-200 text-stone-600 dark:border-line dark:text-stone-300',
  wordmark: '[&_span]:text-stone-900 dark:[&_span]:text-stone-50',
  tagline: 'text-stone-500 dark:text-smoke',
  link: 'text-stone-600 hover:text-stone-900 dark:text-smoke dark:hover:text-stone-100',
  copyright: 'text-stone-500 dark:text-smoke',
  creditLabel: 'text-stone-400 dark:text-smoke/50',
  // Two gradients, because this footer has no colour of its own and therefore
  // no fixed ground: stone-600 against the light page, whitesmoke against the
  // dark one. The dark footer above needs only the one — it is near-black in
  // both themes.
  sheen:
    'bg-[linear-gradient(105deg,rgba(87,83,78,0.45)_0%,rgba(87,83,78,1)_45%,rgba(87,83,78,0.45)_75%)] dark:bg-[linear-gradient(105deg,rgba(245,245,245,0.45)_0%,rgba(245,245,245,1)_45%,rgba(245,245,245,0.45)_75%)] forced-colors:text-stone-700 dark:forced-colors:text-smoke',
}

const TONES: Record<FooterStyle, FooterTone> = {
  dark: DARK,
  light: LIGHT,
  // Minimal is the light ground with a different arrangement, not a third
  // palette — see the branch below.
  minimal: LIGHT,
}

export async function SiteFooter({ lang, style }: { lang: Locale; style: FooterStyle }) {
  const dict = getDictionary(lang)
  // Both cached and both cheap; running them together keeps the footer from
  // adding two serial round trips to every page on the site.
  const [site, categories] = await Promise.all([getSiteContent(lang), getCategories(lang)])
  const tone = TONES[style]

  /**
   * Where a category link goes.
   *
   * The shop root with a `category` query, which is exactly what the sidebar
   * filter links produce — so arriving from the footer lands on the same page,
   * with the same filter chip already active, that a shopper would have reached
   * by ticking it themselves. A fresh query string rather than one merged into
   * the current filters, because a link at the foot of a product page is a
   * fresh start, not a refinement of something the reader was doing.
   */
  const categoryHref = (slug: string) => `${withLocale(lang)}?category=${encodeURIComponent(slug)}`

  const contactLink = site.contact.enabled
    ? { href: withLocale(lang, '/contact'), label: dict.footer.contact }
    : null

  const credit = (
    // The wording is fixed — it is a credit, not copy — while where it points
    // comes from Site Settings. Clearing that field leaves the same sentence as
    // plain text: losing the destination should not lose the signature.
    //
    // `lang="en"` because the wording is fixed English in both locales. It
    // earns its keep twice: a screen reader on the Arabic page reads it with an
    // English voice, and the RTL rule that flattens `uppercase` for Arabic
    // script leaves it alone (see styles.css).
    <p lang="en" className={`text-xs tracking-[0.18em] uppercase ${tone.creditLabel}`}>
      Built By <CreditName href={site.creditUrl} sheen={tone.sheen} />
    </p>
  )

  /**
   * One centred line and nothing else: the wordmark, the categories, the social
   * row, and the two claims the foot of a shop is obliged to carry.
   *
   * The categories are here as a single wrapped row rather than as the column
   * the other two styles get. A minimal footer that grows a three-column
   * directory is not minimal any more — but leaving a shop's own categories out
   * of its footer entirely because of a style choice made elsewhere is worse,
   * so they are kept and compressed. The tagline and the shop-all link are
   * still dropped, as they were.
   */
  if (style === 'minimal') {
    return (
      <footer className={`mt-20 sm:mt-24 ${tone.shell}`}>
        <div className="site-container flex flex-col items-center gap-4 py-10 text-center">
          <div className={tone.wordmark}>
            <SiteLogo
              logo={site.logo}
              brand={site.brand}
              size="footer"
              withBrandName={site.showBrandNameWithLogo}
            />
          </div>
          {(categories.length > 0 || contactLink) && (
            <nav aria-label={dict.footer.categoriesLabel}>
              <ul className="flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm">
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={categoryHref(category.slug)}
                      className={`inline-flex min-h-11 items-center transition-colors sm:min-h-0 ${tone.link}`}
                    >
                      {category.title}
                    </Link>
                  </li>
                ))}
                {contactLink && (
                  <li>
                    <Link
                      href={contactLink.href}
                      className={`inline-flex min-h-11 items-center transition-colors sm:min-h-0 ${tone.link}`}
                    >
                      {contactLink.label}
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
          )}
          <SocialLinks links={site.social} label={dict.footer.followUs} />
          <div className="flex flex-col items-center gap-1 text-xs">
            <p className={tone.copyright}>{site.footerCopyright}</p>
            {credit}
          </div>
        </div>
      </footer>
    )
  }

  return (
    <footer className={`mt-20 sm:mt-24 ${tone.shell}`}>
      <div className="site-container py-12">
        {/* A grid rather than the two ends of a flex row it used to be: with the
            shop's own categories in here there are three blocks to place, and
            "push them apart" stops being an arrangement once there is something
            in the middle. Two columns on a phone-and-a-half, three from `lg`. */}
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr]">
          <div className="flex flex-col items-start">
            {/* The wordmark falls back to plain text styled for a light page,
                so on any other ground it has to be told where it is. */}
            <div className={tone.wordmark}>
              <SiteLogo
                logo={site.logo}
                brand={site.brand}
                size="footer"
                withBrandName={site.showBrandNameWithLogo}
              />
            </div>
            <p className={`mt-3 max-w-xs text-sm ${tone.tagline}`}>{site.footerTagline}</p>
            {/* Negative inline-start margin pulls the 44px icon buttons' own
                padding back to the column edge, so the row lines up with the
                text above rather than looking indented by its hit areas. */}
            <div className="-ms-3 mt-5">
              <SocialLinks links={site.social} label={dict.footer.followUs} />
            </div>
          </div>

          {/* Every category the shop has created, straight from the panel — add
              one and it is here on the next page view. Dropped entirely rather
              than rendered as a heading over nothing when there are none, which
              is what a brand-new shop looks like. */}
          {categories.length > 0 && (
            <FooterColumn title={dict.footer.shopByCategory} tone={tone}>
              {/* Past six the single column is taller than everything beside it
                  and the footer stops looking like a footer, so it splits. */}
              <ul className={categories.length > 6 ? 'grid grid-cols-2 gap-x-6' : undefined}>
                {categories.map((category) => (
                  <li key={category.id}>
                    <Link
                      href={categoryHref(category.slug)}
                      className={`inline-flex min-h-11 items-center transition-colors sm:min-h-0 sm:py-0.5 ${tone.link}`}
                    >
                      {category.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </FooterColumn>
          )}

          <FooterColumn title={dict.footer.explore} tone={tone}>
            <ul>
              <li>
                <Link
                  href={withLocale(lang)}
                  className={`inline-flex min-h-11 items-center transition-colors sm:min-h-0 sm:py-0.5 ${tone.link}`}
                >
                  {dict.footer.shopAll}
                </Link>
              </li>
              {contactLink && (
                <li>
                  <Link
                    href={contactLink.href}
                    className={`inline-flex min-h-11 items-center transition-colors sm:min-h-0 sm:py-0.5 ${tone.link}`}
                  >
                    {contactLink.label}
                  </Link>
                </li>
              )}
            </ul>
          </FooterColumn>
        </div>

        {/* The bottom line holds two different claims, so they sit at opposite
            ends rather than stacked: the shop's copyright — editable in Site
            Settings — and the developer's signature, which is not. Logical
            `justify-between` puts the signature on the right in English and on
            the left in Arabic, opposite the copyright either way.

            Stacked below `sm`, where a phone has no room to put anything at
            opposite ends of anything. */}
        <div className="mt-10 flex flex-col gap-3 border-t border-line pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
          <p className={tone.copyright}>{site.footerCopyright}</p>
          {credit}
        </div>
      </div>
    </footer>
  )
}

/**
 * A titled column of links.
 *
 * A `<nav>` per column rather than one wrapping both: they are two different
 * lists with two different headings, and a screen reader offered "navigation"
 * twice with the heading as its name can tell them apart. The heading is what
 * `aria-labelledby` points at, so the label and the visible title cannot drift.
 */
function FooterColumn({
  title,
  tone,
  children,
}: {
  title: string
  tone: FooterTone
  children: ReactNode
}) {
  const id = `footer-${title.replace(/\s+/g, '-').toLowerCase()}`
  return (
    <nav aria-labelledby={id}>
      <h2 id={id} className={`text-xs font-medium tracking-[0.14em] uppercase ${tone.creditLabel}`}>
        {title}
      </h2>
      <div className="mt-3 text-sm">{children}</div>
    </nav>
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
 * than as more of the label in front of it. That contrast is the effect — no
 * colour beyond the one the footer is already using.
 *
 * The lit state is a sheen that travels across the letters rather than a rule
 * drawn under them. The text is painted by a gradient through `bg-clip-text`,
 * and hovering slides that gradient, so the highlight passes along the name and
 * settles bright. `forced-colors` puts the colour back for High Contrast mode,
 * where a clipped background paints nothing and the name would otherwise be
 * invisible.
 */
function CreditName({ href, sheen }: { href: string | null; sheen: string }) {
  // The gradient itself comes from the footer's tone, since which colour reads
  // as "the name" depends entirely on what it is being read against.
  const shared = `font-serif text-sm normal-case italic tracking-normal ${sheen} bg-clip-text text-transparent bg-size-[260%_100%] forced-colors:bg-none`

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
      className={`${shared} rounded-control bg-position-[100%_0] transition-[background-position] duration-700 ease-out hover:bg-position-[0_0] focus-visible:bg-position-[0_0] focus-visible:ring-2 focus-visible:ring-smoke/70 focus-visible:outline-none`}
    >
      {CREDIT_NAME}
    </a>
  )
}
