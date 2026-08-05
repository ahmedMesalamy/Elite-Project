import type { SVGProps } from 'react'

import type { SocialNetwork } from '@/lib/site-settings'

/**
 * The footer's social row.
 *
 * Each link is named for assistive tech — a bare glyph announces as "link" and
 * nothing else — and carries `rel="noreferrer"` alongside `target="_blank"`,
 * so an external page opened from here cannot reach back through
 * `window.opener`.
 *
 * The marks are drawn as paths rather than pulled from a brand icon package:
 * three glyphs is not worth a dependency that ships a thousand.
 */
export function SocialLinks({
  links,
  label,
}: {
  links: { network: SocialNetwork; url: string }[]
  /** Names the group, e.g. "Follow us". */
  label: string
}) {
  if (links.length === 0) return null

  return (
    <ul className="flex items-center gap-1" aria-label={label}>
      {links.map(({ network, url }) => {
        const Icon = ICONS[network]
        return (
          <li key={network}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer noopener"
              aria-label={NAMES[network]}
              title={NAMES[network]}
              className="inline-flex h-11 w-11 items-center justify-center rounded-full text-stone-400 transition-colors hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-stone-400 focus-visible:outline-none"
            >
              <Icon />
            </a>
          </li>
        )
      })}
    </ul>
  )
}

/** Proper nouns — the same in both languages, so not in the dictionaries. */
const NAMES: Record<SocialNetwork, string> = {
  facebook: 'Facebook',
  instagram: 'Instagram',
  tiktok: 'TikTok',
}

const iconProps: SVGProps<SVGSVGElement> = {
  width: 20,
  height: 20,
  viewBox: '0 0 24 24',
  fill: 'currentColor',
  'aria-hidden': true,
}

function FacebookIcon() {
  return (
    <svg {...iconProps}>
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.45 2.91h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94Z" />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg {...iconProps} fill="none" stroke="currentColor" strokeWidth={1.9}>
      <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.6" cy="6.4" r="1.1" fill="currentColor" stroke="none" />
    </svg>
  )
}

function TikTokIcon() {
  return (
    <svg {...iconProps}>
      <path d="M16.5 2h-3v13.2a2.6 2.6 0 1 1-2-2.53V9.5a5.7 5.7 0 1 0 5 5.66V8.9a6.6 6.6 0 0 0 3.8 1.2V7a3.8 3.8 0 0 1-3.8-3.8V2Z" />
    </svg>
  )
}

const ICONS: Record<SocialNetwork, () => React.ReactElement> = {
  facebook: FacebookIcon,
  instagram: InstagramIcon,
  tiktok: TikTokIcon,
}
