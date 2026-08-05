import type { Locale } from '@/i18n'
import type { Product } from '@/payload-types'
import { getProductImages } from '@/lib/media'
import { SERVER_URL } from '@/lib/server-url'

const BASE = SERVER_URL.replace(/\/+$/, '')

/**
 * schema.org Product data for search engines.
 *
 * This is what turns a search result into a rich one — price, currency and
 * availability shown next to the link. It restates what the page already
 * displays, in the one format crawlers parse reliably.
 *
 * Rendered as a JSON <script>, which React does execute-nothing with: the type
 * is `application/ld+json`, so browsers treat it as data, and `JSON.stringify`
 * escapes the product's own text. The one character it does not escape is `<`,
 * which could otherwise close this tag early from inside a product title.
 */
export function ProductJsonLd({
  product,
  lang,
  url,
}: {
  product: Product
  lang: Locale
  url: string
}) {
  const images = getProductImages(product)
  const inStock = (product.variants ?? []).some((variant) => variant.stock > 0)

  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    description: product.description ?? undefined,
    image: images.map((image) => (image.url.startsWith('http') ? image.url : `${BASE}${image.url}`)),
    inLanguage: lang,
    offers: {
      '@type': 'Offer',
      url: `${BASE}${url}`,
      price: product.price,
      priceCurrency: 'USD',
      availability: inStock
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
    },
  }

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  )
}
