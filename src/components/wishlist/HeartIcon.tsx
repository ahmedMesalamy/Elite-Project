import type { SVGProps } from 'react'

/**
 * The save-for-later heart, shared by the button on a product and the header
 * link to the saved list — so the thing you tap and the place it goes are
 * visibly the same idea.
 *
 * `filled` is the saved state on the product button; the header link always
 * draws the outline, since it stands for the list rather than one item in it.
 */
export function HeartIcon({
  filled = false,
  ...props
}: { filled?: boolean } & SVGProps<SVGSVGElement>) {
  return (
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
      {...props}
    >
      <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21.2l7.8-7.8 1.1-1.1a5.5 5.5 0 0 0 0-7.8Z" />
    </svg>
  )
}
