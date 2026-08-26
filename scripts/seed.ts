import config from '@payload-config'
import { getPayload } from 'payload'

import { colorLabel } from '../src/lib/colors'
import { EGYPT_GOVERNORATES } from '../src/lib/governorates'
import { CATEGORIES, PRODUCTS, SEED_MEDIA_PREFIX, SWATCHES } from './seed-data'

// Build a labeled placeholder image URL for a given clothing color.
function placeholderUrl(text: string, color: string): string {
  const sw = SWATCHES[color] ?? { bg: '9ca3af', fg: '171717' }
  return `https://placehold.co/600x800/${sw.bg}/${sw.fg}/png?text=${encodeURIComponent(text)}`
}

// Small deterministic "stock" so numbers look varied but stay stable across runs.
function stockFor(slug: string, color: string, size: string): number {
  return 6 + ((slug.length + color.length + size.length) % 18)
}

async function seed() {
  const payload = await getPayload({ config })

  // 0. Governorates — where the shop delivers, and what each destination costs.
  //
  // Deployments get these from the migration that created the table, because a
  // checkout with no governorates cannot quote a delivery charge and so cannot
  // take an order at all. Development never reads that folder (`next dev` runs
  // Payload in push mode), so the same rows have to be laid down here or a
  // local checkout is dead on arrival.
  //
  // Matched on `code`, so re-running this after editing a fee or a name changes
  // nothing — those are the shop's numbers by then, not these defaults.
  let newGovernorates = 0
  for (const governorate of EGYPT_GOVERNORATES) {
    const existing = await payload.find({
      collection: 'governorates',
      where: { code: { equals: governorate.code } },
      limit: 1,
    })
    if (existing.docs[0]) continue

    const created = await payload.create({
      collection: 'governorates',
      data: {
        code: governorate.code,
        name: governorate.name,
        deliveryFee: governorate.deliveryFee,
        sortOrder: governorate.sortOrder,
        enabled: true,
      },
      locale: 'en',
    })
    await payload.update({
      collection: 'governorates',
      id: created.id,
      data: { name: governorate.nameAr },
      locale: 'ar',
    })
    newGovernorates += 1
  }
  payload.logger.info(
    `Governorates: ${newGovernorates} created, ${EGYPT_GOVERNORATES.length - newGovernorates} already present.`,
  )

  // 1. Categories — create only if the slug doesn't already exist.
  const categoryIdBySlug = new Map<string, number>()
  for (const cat of CATEGORIES) {
    const existing = await payload.find({
      collection: 'categories',
      where: { slug: { equals: cat.slug } },
      limit: 1,
    })
    if (existing.docs[0]) {
      // The document predates localization (or a previous seed run), so top up
      // the Arabic locale without touching the English copy. Re-running the
      // seed after adding a translation therefore fills it in rather than
      // silently skipping the document.
      await payload.update({
        collection: 'categories',
        id: existing.docs[0].id,
        data: { title: cat.titleAr },
        locale: 'ar',
      })
      categoryIdBySlug.set(cat.slug, existing.docs[0].id)
      payload.logger.info(`Category already exists: ${cat.slug} (ar translation ensured)`)
    } else {
      // Create writes the default locale (en); a follow-up update targeting
      // `locale: 'ar'` fills the Arabic column of the same document.
      const created = await payload.create({
        collection: 'categories',
        data: { title: cat.title, slug: cat.slug },
        locale: 'en',
      })
      await payload.update({
        collection: 'categories',
        id: created.id,
        data: { title: cat.titleAr },
        locale: 'ar',
      })
      categoryIdBySlug.set(cat.slug, created.id)
      payload.logger.info(`Created category: ${cat.slug} (en + ar)`)
    }
  }

  // 2. Products — skip entirely if a product with this slug already exists
  //    (so re-running the seed doesn't create duplicate media/products).
  for (const p of PRODUCTS) {
    const existing = await payload.find({
      collection: 'products',
      where: { slug: { equals: p.slug } },
      limit: 1,
    })
    if (existing.docs[0]) {
      // Same as categories: don't recreate the product (that would duplicate
      // its media), but do make sure the Arabic translation is present.
      await payload.update({
        collection: 'products',
        id: existing.docs[0].id,
        data: { title: p.titleAr, description: p.descriptionAr },
        locale: 'ar',
      })
      payload.logger.info(`Product already exists: ${p.slug} (ar translation ensured)`)
      continue
    }

    // Upload one placeholder image per color into the Media collection.
    const imageIds: number[] = []
    for (const color of p.colors) {
      const res = await fetch(placeholderUrl(`${p.title}\n${color}`, color))
      if (!res.ok) throw new Error(`Image fetch failed (${res.status}) for ${p.slug} / ${color}`)
      const data = Buffer.from(await res.arrayBuffer())
      const media = await payload.create({
        collection: 'media',
        data: { alt: `${p.title} in ${color}` },
        file: {
          data,
          mimetype: 'image/png',
          name: `${SEED_MEDIA_PREFIX}${p.slug}-${color.toLowerCase()}.png`,
          size: data.length,
        },
        locale: 'en',
      })
      // Alt text is localized too, so screen readers announce the image in
      // the language the page is being read in.
      await payload.update({
        collection: 'media',
        id: media.id,
        data: { alt: `${p.titleAr} باللون ${colorLabel(color, 'ar')}` },
        locale: 'ar',
      })
      imageIds.push(media.id)
    }

    // One variant per color × size combination.
    const variants = p.colors.flatMap((color) =>
      p.sizes.map((size) => ({
        size,
        color,
        stock: stockFor(p.slug, color, size),
        sku: `${p.slug}-${color}-${size}`.toUpperCase().replace(/[^A-Z0-9-]/g, ''),
      })),
    )

    const product = await payload.create({
      collection: 'products',
      data: {
        title: p.title,
        slug: p.slug,
        description: p.description,
        price: p.price,
        images: imageIds,
        categories: [categoryIdBySlug.get(p.categorySlug)!],
        variants,
      },
      locale: 'en',
    })
    // Only the localized fields need restating — price, images, categories and
    // variants are shared by every locale on the same document.
    await payload.update({
      collection: 'products',
      id: product.id,
      data: { title: p.titleAr, description: p.descriptionAr },
      locale: 'ar',
    })
    payload.logger.info(
      `Created product: ${p.slug} (en + ar, ${imageIds.length} images, ${variants.length} variants)`,
    )
  }

  payload.logger.info('✅ Seed complete')
  process.exit(0)
}

// Top-level await so `payload run` waits for the seed to finish before exiting.
try {
  await seed()
} catch (err) {
  console.error(err)
  process.exit(1)
}
