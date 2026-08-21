import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'

import { AddToCart } from '@/components/cart/AddToCart'
import { WishlistButton } from '@/components/wishlist/WishlistButton'
import { LOCALES, getDictionary, toLocale, withLocale } from '@/i18n'
import type { Category } from '@/payload-types'
import { getProductImages } from '@/lib/media'
import { ProductCard } from '@/components/ProductCard'
import { ProductGrid } from '@/components/ProductGrid'
import { ProductPrice } from '@/components/ProductPrice'
import { ProductJsonLd } from '@/components/ProductJsonLd'
import { getProductBySlug, getRelatedProducts } from '@/lib/queries'
import { decodeSlugParam } from '@/lib/route-params'
import { getSiteContent } from '@/lib/site-settings'

type Params = { params: Promise<{ slug: string; lang: string }> }

export async function generateMetadata({ params }: Params) {
  const { slug: rawSlug, lang: rawLang } = await params
  const slug = decodeSlugParam(rawSlug)
  const lang = toLocale(rawLang)
  const dict = getDictionary(lang)
  const product = await getProductBySlug(slug, lang)

  return {
    title: product ? `${product.title} — ${dict.meta.title}` : dict.meta.notFound,
    description: product?.description ?? dict.meta.description,
    // The slug is shared across languages, so each product has a clean
    // one-to-one translation pair for search engines to follow.
    alternates: {
      canonical: withLocale(lang, `/products/${slug}`),
      languages: Object.fromEntries(
        LOCALES.map((locale) => [locale, withLocale(locale, `/products/${slug}`)]),
      ),
    },
  }
}

export default async function ProductPage({ params }: Params) {
  const { slug: rawSlug, lang: rawLang } = await params
  const slug = decodeSlugParam(rawSlug)
  const lang = toLocale(rawLang)
  const dict = getDictionary(lang)

  const product = await getProductBySlug(slug, lang)
  if (!product) notFound()

  const related = await getRelatedProducts(product, lang)
  // Free with this render: the layout above already read Site Settings, and
  // `getSiteContent` de-dupes per request.
  const { promotions, layout } = await getSiteContent(lang)
  const images = getProductImages(product)
  const variants = (product.variants ?? []).map((v) => ({
    size: v.size,
    color: v.color,
    stock: v.stock,
  }))
  const sizes = [...new Set(variants.map((v) => v.size))]
  const colors = [...new Set(variants.map((v) => v.color))]
  // With depth >= 1 the categories are populated objects; grab the first.
  const category = (product.categories ?? []).find((c): c is Category => typeof c === 'object')

  return (
    <div>
      <ProductJsonLd
        product={product}
        lang={lang}
        url={withLocale(lang, `/products/${product.slug}`)}
      />

      {/* Breadcrumb */}
      {/* Wraps because the last crumb is the product title, which is editable
          copy and routinely longer than a phone is wide. */}
      <nav className="mb-6 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-500 dark:text-smoke">
        {/* 24px is WCAG 2.5.8's minimum target; a breadcrumb sized for a thumb
            would out-weigh the product title it sits above. */}
        <Link
          href={withLocale(lang)}
          className="inline-flex min-h-6 items-center hover:text-stone-900 dark:hover:text-stone-100"
        >
          {dict.product.home}
        </Link>
        {category && (
          <>
            <span aria-hidden>/</span>
            <Link
              href={`${withLocale(lang)}?category=${category.slug}`}
              className="inline-flex min-h-6 items-center hover:text-stone-900 dark:hover:text-stone-100"
            >
              {category.title}
            </Link>
          </>
        )}
        <span aria-hidden>/</span>
        <span className="text-stone-900 dark:text-stone-100">{product.title}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
        {/* Gallery */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
          {images.length > 0 ? (
            images.map((image, i) => (
              <div
                key={i}
                // Same tinted tile and same `object-contain` as the grid card,
                // so the product a shopper tapped is the product they land on
                // — a cut-out cropped here after being whole on the card reads
                // as a different photo.
                className={`aspect-4/5 overflow-hidden rounded-control bg-surface p-6 sm:p-8 dark:bg-stone-900 ${
                  i === 0 ? 'sm:col-span-2 lg:col-span-1' : ''
                }`}
              >
                {/* Inner box carries the positioning; see ProductCard for why
                    the padding cannot sit on the image's own container. */}
                <div className="relative h-full w-full">
                  <Image
                    src={image.url}
                    alt={image.alt}
                    fill
                    sizes="(min-width: 1024px) 45vw, 100vw"
                    className="object-contain"
                    priority={i === 0}
                  />
                </div>
              </div>
            ))
          ) : (
            <div className="flex aspect-4/5 items-center justify-center rounded-control bg-stone-100 text-stone-400 dark:text-smoke dark:bg-stone-900">
              {dict.common.noImage}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          {category && (
            <p className="text-xs tracking-[0.2em] text-stone-500 uppercase dark:text-smoke">
              {category.title}
            </p>
          )}
          <h1 className="mt-2 font-serif text-2xl leading-tight text-stone-900 sm:text-3xl md:text-4xl dark:text-stone-50">
            {product.title}
          </h1>
          <div className="mt-4 flex items-center justify-between gap-4">
            <ProductPrice
              price={product.price}
              compareAtPrice={product.compareAtPrice}
              lang={lang}
              size="lg"
            />
            <WishlistButton productId={product.id} />
          </div>

          {product.description && (
            <p className="mt-6 max-w-prose leading-relaxed text-stone-600 dark:text-stone-300">
              {product.description}
            </p>
          )}

          <AddToCart
            productId={product.id}
            slug={product.slug}
            title={product.title}
            price={product.price}
            image={images[0] ? { url: images[0].url, alt: images[0].alt } : null}
            variants={variants}
            sizes={sizes}
            colors={colors}
          />

          {/* Was a hard-coded "Free shipping over $75". It now quotes the live
              free-delivery offer — the same sentence the banner shows — and
              drops the delivery half entirely when the shop is not running it,
              rather than promising something the checkout will not honour.

              The banner wording is a sentence and ends in a full stop; here it
              is the first half of a middot-separated pair, where that stop
              would read as "$75.00. · 30-day returns". Trimmed rather than
              removed at the source, because the banner still wants it — and
              because an editor's own wording gets the same treatment. */}
          <p className="mt-4 text-center text-xs text-stone-400 dark:text-smoke">
            {[
              promotions.freeDelivery?.message.replace(/[.\u06D4]\s*$/, ''),
              dict.product.returnsNote,
            ]
              .filter(Boolean)
              .join(' · ')}
          </p>
        </div>
      </div>

      {related.length > 0 && (
        <section className="mt-24">
          <h2 className="border-b border-stone-200 pb-3 text-sm font-medium tracking-wide text-stone-500 uppercase dark:border-line dark:text-smoke">
            {dict.product.related}
          </h2>
          <ProductGrid density={layout.productGrid}>
            {related.map((item) => (
              <ProductCard
                key={item.id}
                product={item}
                lang={lang}
                cardStyle={layout.productCard}
                imageFit={layout.imageFit}
              />
            ))}
          </ProductGrid>
        </section>
      )}
    </div>
  )
}
