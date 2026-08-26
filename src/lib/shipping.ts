/**
 * Where the shop delivers.
 *
 * Stripe requires an explicit list before it will collect an address, and it
 * refuses checkout for anywhere not named here — so this is a real business
 * decision, not a default to leave alone. It starts at Egypt because that is
 * what the storefront copy quotes prices in; add ISO 3166-1 alpha-2 codes as
 * the shop starts shipping further.
 *
 * Only the Stripe route reads this, and nothing on the storefront points there
 * while card payments are off — the cash-on-delivery checkout gets its
 * destinations from the `governorates` collection instead, which is a list of
 * places inside one country rather than a list of countries.
 *
 * What delivery *costs* has not lived here for a while either. Three things
 * decide it, in this order: the free-delivery offer in Site Settings → Offers
 * waives it entirely above a threshold; otherwise the chosen governorate's own
 * charge applies; and with no governorate chosen, the fallback flat rate in
 * that same tab. The arithmetic that applies all three is `cartTotals` in
 * `src/lib/promotions.ts`.
 */
export const SHIPPING_COUNTRIES = ['EG']
