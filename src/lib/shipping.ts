/**
 * Where the shop delivers.
 *
 * Stripe requires an explicit list before it will collect an address, and it
 * refuses checkout for anywhere not named here — so this is a real business
 * decision, not a default to leave alone. It starts at Egypt because that is
 * what the storefront copy quotes prices in; add ISO 3166-1 alpha-2 codes as
 * the shop starts shipping further.
 *
 * What delivery *costs* no longer lives here. The flat rate and the value at
 * which it is waived are both editable in Site Settings → Offers, and the
 * arithmetic that reads them is in `src/lib/promotions.ts`.
 */
export const SHIPPING_COUNTRIES = ['EG']
