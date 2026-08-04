import config from '@payload-config'
import { getPayload } from 'payload'

import { CATEGORIES, PRODUCTS, SEED_MEDIA_PREFIX } from './seed-data'

// Removes everything the seed script created — sample products, their media,
// and the sample categories. Your own products/categories are left untouched.
async function unseed() {
  const payload = await getPayload({ config })

  for (const p of PRODUCTS) {
    const result = await payload.delete({
      collection: 'products',
      where: { slug: { equals: p.slug } },
    })
    if (result.docs.length) payload.logger.info(`Deleted product: ${p.slug}`)
  }

  const media = await payload.delete({
    collection: 'media',
    where: { filename: { like: SEED_MEDIA_PREFIX } },
  })
  payload.logger.info(`Deleted ${media.docs.length} seed media file(s)`)

  for (const cat of CATEGORIES) {
    const result = await payload.delete({
      collection: 'categories',
      where: { slug: { equals: cat.slug } },
    })
    if (result.docs.length) payload.logger.info(`Deleted category: ${cat.slug}`)
  }

  payload.logger.info('✅ Cleanup complete')
  process.exit(0)
}

// Top-level await so `payload run` waits for cleanup to finish before exiting.
try {
  await unseed()
} catch (err) {
  console.error(err)
  process.exit(1)
}
