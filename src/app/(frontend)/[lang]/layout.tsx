import type { Metadata } from 'next'
import {
  Amiri,
  Fraunces,
  Inter,
  Noto_Sans_Arabic,
  Playfair_Display,
  Space_Grotesk,
} from 'next/font/google'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import type { ReactNode } from 'react'

import { AnnouncementBar } from '@/components/AnnouncementBar'
import { CartProvider } from '@/components/cart/CartProvider'
import { I18nProvider } from '@/components/i18n/I18nProvider'
import { LayoutProvider } from '@/components/layout/LayoutProvider'
import { PromoBanners } from '@/components/promo/PromoBanners'
import { PromotionsProvider } from '@/components/promo/PromotionsProvider'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { ThemeProvider } from '@/components/theme/ThemeProvider'
import { WishlistProvider } from '@/components/wishlist/WishlistProvider'
import { THEME_COLORS, THEME_COOKIE, toThemePreference } from '@/components/theme/theme'
import { LOCALES, LOCALE_DIR, isLocale } from '@/i18n'
import { getSiteContent } from '@/lib/site-settings'
import '../styles.css'

// Latin: Inter for UI/body, Fraunces (a refined old-style serif) for display.
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap' })
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap' })

// The other three display faces Site Settings can select. Declared here and
// never referenced unless chosen: `--font-display` resolves to exactly one of
// them (see styles.css), and a family nothing references is a family the
// browser never downloads. `preload: false` is what makes that true — without
// it next/font emits a preload link for every family this module imports, and
// a shop using Fraunces would be fetching Playfair and Space Grotesk to render
// not one glyph with them. The same measurement that took 449KB of Arabic
// fonts off the English page.
const playfair = Playfair_Display({
  subsets: ['latin'],
  variable: '--font-playfair',
  display: 'swap',
  preload: false,
})
const grotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-grotesk',
  display: 'swap',
  preload: false,
})

// Arabic counterparts — neither Latin face above ships Arabic glyphs, so without
// these the browser would fall back to a default system Arabic font and the
// Arabic site would lose the typographic character of the English one.
// Noto Sans Arabic answers Inter; Amiri is a Naskh serif that answers Fraunces.
//
// `preload: false` is the important part. `next/font/google` preloads by
// default, which emits a <link rel="preload"> for every family imported by this
// module — and this module is shared by both locales, so the English page was
// downloading both Arabic faces to render not one glyph with them. Measured at
// 449KB of fonts on /en, more than every image on the page combined.
//
// Without the preload link the browser fetches a font only when it finds text
// that needs it, which on the Arabic side is immediately and on the English
// side is never. `display: swap` already governs what shows in the meantime.
const notoArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  variable: '--font-noto-arabic',
  display: 'swap',
  preload: false,
})
const amiri = Amiri({
  subsets: ['arabic'],
  weight: ['400', '700'],
  variable: '--font-amiri',
  display: 'swap',
  preload: false,
})

// The Latin faces carry both languages: Arabic pages still set prices, sizes
// and any Latin brand name in them (see the RTL font stacks in styles.css), so
// they belong on every page. The Arabic variables are only defined on Arabic
// pages, so on an English page nothing can even reference those families.
const LATIN_VARIABLES = [
  inter.variable,
  fraunces.variable,
  playfair.variable,
  grotesk.variable,
].join(' ')
const ARABIC_VARIABLES = [notoArabic.variable, amiri.variable].join(' ')

const fontVariables = (lang: string) =>
  lang === 'ar' ? `${LATIN_VARIABLES} ${ARABIC_VARIABLES}` : LATIN_VARIABLES

// Pre-render both languages at build time instead of on first request.
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>
}): Promise<Metadata> {
  const { lang } = await params
  if (!isLocale(lang)) return {}
  // Title and description are editable per language under Site Settings → SEO.
  const { meta } = await getSiteContent(lang)

  return {
    title: meta.title,
    description: meta.description,
    // Tells search engines these are translations of one another rather than
    // duplicate content, and which one to serve for a given user's language.
    alternates: {
      canonical: `/${lang}`,
      languages: Object.fromEntries(LOCALES.map((locale) => [locale, `/${locale}`])),
    },
    openGraph: {
      title: meta.title,
      description: meta.description,
      locale: lang === 'ar' ? 'ar_EG' : 'en_US',
    },
  }
}

export default async function RootLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ lang: string }>
}) {
  const { lang } = await params
  // The middleware only ever routes valid locales here, but a hand-typed
  // /fr/... would still reach this layout — reject it rather than render
  // against an undefined dictionary.
  if (!isLocale(lang)) notFound()

  // The shopper's theme, read server-side so the very first byte of HTML is
  // already in the right theme. `system` is left unresolved on purpose — CSS
  // resolves it against prefers-color-scheme, which the server cannot know.
  const preference = toThemePreference((await cookies()).get(THEME_COOKIE)?.value)

  // The offers, read here so they reach the bag page — a Client Component that
  // has to price a bag — without it fetching them itself. Free either way: the
  // header and footer already read this global on every render, and the read is
  // de-duped per request (see `getSiteContent`).
  const { promotions, layout } = await getSiteContent(lang)

  return (
    <html
      lang={lang}
      dir={LOCALE_DIR[lang]}
      className={fontVariables(lang)}
      data-theme={preference}
      // Corners and page width ride the same mechanism the theme does: an
      // attribute here, CSS variables redefined against it in styles.css. That
      // is what lets one editor choice reach a button in the footer and a card
      // in the grid without either component being told about it — and it is
      // resolved before the first byte of HTML, so nothing reflows into place.
      data-corners={layout.corners}
      data-width={layout.contentWidth}
      data-heading={layout.headingFont}
      data-accent={layout.accent}
      data-buttons={layout.buttons}
    >
      <head>
        {/* Mobile browser chrome. While following the OS we hand the browser
            both options and let it pick; an explicit choice needs only one. */}
        {preference === 'system' ? (
          <>
            <meta
              name="theme-color"
              media="(prefers-color-scheme: light)"
              content={THEME_COLORS.light}
            />
            <meta
              name="theme-color"
              media="(prefers-color-scheme: dark)"
              content={THEME_COLORS.dark}
            />
          </>
        ) : (
          <meta name="theme-color" content={THEME_COLORS[preference]} />
        )}
      </head>
      {/* `bg-background` re-themes from the CSS variable rather than needing a
          `dark:` counterpart — see the surface tokens in styles.css. */}
      <body className="flex min-h-screen flex-col bg-background font-sans text-stone-900 antialiased dark:text-stone-100">
        <ThemeProvider initialPreference={preference}>
          <I18nProvider locale={lang}>
            <LayoutProvider layout={layout}>
              <PromotionsProvider promotions={promotions}>
                <CartProvider>
                  <WishlistProvider>
                    <AnnouncementBar lang={lang} />
                    {/* Under the announcement bar rather than over it: that strip
                      is the shop's standing message, and an offer that comes
                      and goes should not push it around. */}
                    <PromoBanners promotions={promotions} placement="everywhere" />
                    <SiteHeader lang={lang} layout={layout.header} />
                    <main className="site-container flex-1 py-8 sm:py-10">{children}</main>
                    <SiteFooter lang={lang} style={layout.footer} />
                  </WishlistProvider>
                </CartProvider>
              </PromotionsProvider>
            </LayoutProvider>
          </I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
