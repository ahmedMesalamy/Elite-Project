import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slugField'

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
