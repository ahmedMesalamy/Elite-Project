import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slugField'
import { CACHE_TAGS, revalidateTags } from '../lib/cache'

export const Categories: CollectionConfig = {
  slug: 'categories',
  // `{ en, ar }` instead of a plain string: Payload picks the entry matching the
  // staff member's admin language, so the nav reads "Categories" or "الفئات".
  labels: {
    singular: { en: 'Category', ar: 'فئة' },
    plural: { en: 'Categories', ar: 'الفئات' },
  },
  admin: {
    useAsTitle: 'title', // show the category's title in admin lists/dropdowns
    group: { en: 'Shop', ar: 'المتجر' },
  },
  access: {
    // The storefront needs to read categories without logging in.
    read: () => true,
  },
  // Storefront reads of this collection are cached by tag (see
  // src/lib/cache.ts). Dropping the tag on write is what makes an edit in
  // the admin panel show on the next page view, rather than whenever the
  // backstop lifetime happens to expire.
  hooks: {
    afterChange: [() => revalidateTags(CACHE_TAGS.categories)],
    afterDelete: [() => revalidateTags(CACHE_TAGS.categories)],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true, // one title per language
      label: { en: 'Title', ar: 'الاسم' },
    },
    // The slug is deliberately NOT localized — a category keeps one URL across
    // languages (/en/?category=hoodies and /ar/?category=hoodies), so filter
    // links stay valid when the shopper switches language mid-browse.
    slugField(),
  ],
}
