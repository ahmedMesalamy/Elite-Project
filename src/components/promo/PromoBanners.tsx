import type { BannerPlacement, Promotions } from '@/lib/promotions'

import { PromoBanner } from './PromoBanner'
import { PromoToasts, type ToastOffer } from './PromoToasts'

/**
 * Every offer that belongs in one spot, in a fixed order, split by how it is
 * presented.
 *
 * Two offers can run at once, and which of them a given place shows is the
 * editor's call — so this asks the question once, here, rather than leaving two
 * call sites to each remember what `placement` means.
 *
 * Free items first, delivery second, always. The order is not configurable on
 * purpose: the discount is the louder claim, and a shop that switches the two
 * around between the header and the bag page looks like it changed its mind.
 *
 * The split at the bottom is what keeps the popup honest. Five of the six
 * styles are markup in the page flow and stay server-rendered; `popup` floats
 * out of the flow and needs a timer, a dismiss button and a memory, so it goes
 * to a Client Component and nothing else has to become one.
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
  const showing = [
    ...(promotions.freeItem
      ? [{ key: 'free-item', kind: 'gift' as const, ...promotions.freeItem }]
      : []),
    ...(promotions.freeDelivery
      ? [{ key: 'free-delivery', kind: 'delivery' as const, ...promotions.freeDelivery }]
      : []),
  ].filter((offer) => offer.look.placement === placement)

  const inline = showing.filter((offer) => offer.look.style !== 'popup')
  const toasts: ToastOffer[] = showing.filter((offer) => offer.look.style === 'popup')

  // Render nothing rather than an empty wrapper, so the header still sits
  // directly under the announcement bar when no offer is running.
  if (showing.length === 0) return null

  return (
    <>
      {inline.length > 0 && (
        <div className={contained ? 'space-y-3' : undefined}>
          {inline.map((offer) => (
            <div
              key={offer.key}
              // Inside the page the banner is an element on it, so the
              // full-bleed styles need corners to stop looking like they
              // escaped the layout.
              className={contained ? 'overflow-hidden rounded-control' : undefined}
            >
              <PromoBanner
                message={offer.message}
                style={offer.look.style}
                accent={offer.look.accent}
                kind={offer.kind}
                contained={contained}
              />
            </div>
          ))}
        </div>
      )}
      {/* Fixed to the viewport, so `contained` means nothing to it — a toast
          is in the same corner whether the offer was placed site-wide or on
          the bag page alone. */}
      <PromoToasts offers={toasts} />
    </>
  )
}
