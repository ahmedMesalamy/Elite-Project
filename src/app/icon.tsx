import { ImageResponse } from 'next/og'
import sharp from 'sharp'

import { DEFAULT_LOCALE } from '@/i18n/config'
import { SERVER_URL } from '@/lib/server-url'
import { getSiteContent } from '@/lib/site-settings'

/**
 * The browser-tab icon, drawn from the logo uploaded in Site Settings.
 *
 * This replaced a static `icon.svg` whose comment argued the opposite — that a
 * logo which is editable, localized and of any aspect ratio does not survive
 * being drawn at 16 pixels. That objection is answered here rather than
 * ignored: the upload is composited onto a fixed square, scaled to fit inside
 * it rather than cropped or squashed, so whatever shape it arrives in it comes
 * out as a correct 32×32 PNG instead of a 1536×1024 file the browser has to
 * shrink on its own.
 *
 * Read in the default locale only. The logo field is localized, but a browser
 * tab is not: the icon is fetched once for the origin, without a locale in
 * scope, so a per-language mark could not be honoured even if one were set.
 */
export const size = { width: 32, height: 32 }
export const contentType = 'image/png'

/**
 * Rendered per request, for the same reason as `sitemap.ts`: the logo lives in
 * Site Settings, so prerendering this drags Payload — and a live database — into
 * `next build`, which fails on any host that builds somewhere other than where
 * it runs.
 *
 * Not the per-request cost it looks like. `getSiteContent` is memoised for five
 * minutes underneath, so the database is read once per window however many tabs
 * ask, and browsers cache a favicon aggressively on top of that.
 */
export const dynamic = 'force-dynamic'

// Colours from the site's own palette — stone-950 ground, whitesmoke mark —
// matching the wordmark's treatment in the dark footer.
const GROUND = '#0c0a09'
const MARK = '#f5f5f5'

const SERVER_ORIGIN = SERVER_URL.replace(/\/+$/, '')

/**
 * The logo as a data URI, fetched from wherever storage put it and cropped to
 * its own ink.
 *
 * Fetched rather than read off disk, because there is no longer one place the
 * bytes live. With a blob store attached, uploads are on Vercel's CDN and
 * `media/` on this machine is empty; without one they are still on disk. The
 * URL is the only handle that is correct in both, and `toMediaSrc` has already
 * left it either a same-origin path or an absolute CDN address — so a relative
 * one gets our own origin put back for `fetch`, which needs it absolute.
 *
 * Reading a file no longer works here anyway: this route renders per request,
 * so the fetch that used to be impossible at build time is now just a request
 * to a running server.
 *
 * Trimmed because a logo is usually delivered with a wide transparent margin
 * around it. Scaling that whole canvas into 32 pixels shrinks the mark twice —
 * once for the file's own padding, once for the icon — and what reaches the tab
 * is a speck. `trim` discards the uniform border, so the mark itself gets the
 * full square. On a file with no such border it finds nothing to remove and
 * changes nothing.
 *
 * Returns null when the bytes cannot be had at all — the upload row exists but
 * its file is missing, or the store is unreachable — and the caller falls back
 * to the wordmark rather than drawing a blank tile.
 */
async function logoDataUri(
  url: string | undefined,
  mimeType: string | undefined,
): Promise<string | null> {
  if (!url) return null

  let file: Buffer
  try {
    const response = await fetch(url.startsWith('/') ? `${SERVER_ORIGIN}${url}` : url)
    if (!response.ok) return null
    file = Buffer.from(await response.arrayBuffer())
  } catch {
    return null
  }

  try {
    // Re-encoded as PNG whatever it arrived as, so the alpha `trim` relies on
    // survives a JPEG source and the data URI's type is always right.
    const trimmed = await sharp(file).trim().png().toBuffer()
    return `data:image/png;base64,${trimmed.toString('base64')}`
  } catch {
    // Vector art, an unsupported format, or an image that is uniform all over
    // and trims to nothing. The original still draws.
    return `data:${mimeType ?? 'image/png'};base64,${file.toString('base64')}`
  }
}

export default async function Icon() {
  const { logo } = await getSiteContent(DEFAULT_LOCALE)
  const src = logo ? await logoDataUri(logo.url, logo.mimeType) : null

  return new ImageResponse(
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        background: GROUND,
        // A tab icon is a rounded tile everywhere it is shown; matching that
        // here stops the ground reading as a hard square behind the mark.
        borderRadius: 7,
      }}
    >
      {src ? (
        // `img` rather than next/image: this tree is rendered to a PNG on the
        // server by Satori, which knows nothing of Next's image component.
        <img
          src={src}
          alt=""
          width={28}
          height={28}
          // `contain` is the whole point: a 3:2 logo keeps its proportions
          // and letterboxes into the square, where `cover` would crop the
          // ends off a wordmark and `fill` would stretch it.
          style={{ objectFit: 'contain' }}
        />
      ) : (
        // No logo uploaded: the geometric "E" the static icon used to draw,
        // rebuilt from plain boxes. Deliberately not text — rendering a
        // glyph here would mean shipping a font to draw one letter.
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            width: 14,
            height: 16,
          }}
        >
          <div style={{ width: 14, height: 3.2, borderRadius: 1.2, background: MARK }} />
          <div style={{ width: 11, height: 3.2, borderRadius: 1.2, background: MARK }} />
          <div style={{ width: 14, height: 3.2, borderRadius: 1.2, background: MARK }} />
        </div>
      )}
    </div>,
    size,
  )
}
