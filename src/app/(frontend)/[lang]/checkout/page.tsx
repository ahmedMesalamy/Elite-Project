import { CheckoutForm } from '@/components/checkout/CheckoutForm'
import { getDictionary, toLocale } from '@/i18n'
import { getCurrentCustomer } from '@/lib/auth'
import { getDeliveryZones } from '@/lib/delivery'

type Params = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Params) {
  const { lang } = await params
  const dict = getDictionary(toLocale(lang))
  return {
    title: dict.checkoutForm.meta,
    // Nothing to index, and a checkout in a search result is a dead link with
    // an empty bag behind it.
    robots: { index: false, follow: false },
  }
}

/**
 * The checkout: delivery details, and the order placed against them.
 *
 * A Server Component so the governorate list — and the fees the summary prices
 * against — arrive with the HTML rather than after a fetch the shopper waits
 * on. The bag itself lives in `localStorage`, so everything below the form is
 * necessarily client-side; this page's job is to hand `<CheckoutForm>` the two
 * things it cannot read for itself: where the shop delivers, and who is signed
 * in.
 */
export default async function CheckoutPage({ params }: Params) {
  const { lang } = await params
  const locale = toLocale(lang)

  // Both reads at once — neither depends on the other, and the page cannot
  // render until it has both.
  const [zones, customer] = await Promise.all([getDeliveryZones(locale), getCurrentCustomer()])

  return (
    <CheckoutForm
      zones={zones}
      // Saves a signed-in shopper retyping what the shop already knows. Only
      // the fields an account actually holds: the address is not stored on a
      // customer, so it is asked for every time.
      defaults={{
        fullName: [customer?.firstName, customer?.lastName].filter(Boolean).join(' '),
        email: customer?.email ?? '',
      }}
    />
  )
}
