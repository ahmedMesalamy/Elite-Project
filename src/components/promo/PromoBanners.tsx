import type { BannerPlacement, Promotions } from '@/lib/promotions'

import { PromoBanner } from './PromoBanner'

/**
 * Every offer banner that belongs in one spot, in a fixed order.
 *
 * Two offers can run at once, and which of them a given place shows is the
 * editor's call — so this asks the question once, here, rather than leaving two
 * call sites to each remember what `placement` means.
 *
 * Free items first, delivery second, always. The order is not configurable on
 * purpose: the discount is the louder claim, and a shop that switches the two
 * around between the header and the bag page looks like it changed its mind.
 */
export function PromoBanners({
  promotions,
  placement,
  contained = false,
}: {
  promotions: Promotions
  placement: BannerPlacement
  /** True inside the page container — see `PromoBanner`'s own `contained`. */
  contained?: boolean
}) {
  const banners = [
    ...(promotions.freeItem
      ? [{ key: 'free-item', kind: 'gift' as const, ...promotions.freeItem }]
      : []),
    ...(promotions.freeDelivery
      ? [{ key: 'free-delivery', kind: 'delivery' as const, ...promotions.freeDelivery }]
      : []),
  ].filter((banner) => banner.look.placement === placement)

  // Render nothing rather than an empty wrapper, so the header still sits
  // directly under the announcement bar when no offer is running.
  if (banners.length === 0) return null

  return (
    <div className={contained ? 'space-y-3' : undefined}>
      {banners.map((banner) => (
        <div
          key={banner.key}
          // Inside the page the banner is an element on it, so the full-bleed
          // styles need corners to stop looking like they escaped the layout.
          className={contained ? 'overflow-hidden rounded-sm' : undefined}
        >
          <PromoBanner
            message={banner.message}
            look={banner.look}
            kind={banner.kind}
            contained={contained}
          />
        </div>
      ))}
    </div>
  )
}
