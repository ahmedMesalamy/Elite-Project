import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slugField'

export const Categories: CollectionConfig = {
  slug: 'categories',
  admin: {
    useAsTitle: 'title', // show the category's title in admin lists/dropdowns
    group: 'Shop',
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
    },
    // The slug is deliberately NOT localized — a category keeps one URL across
    // languages (/en/?category=hoodies and /ar/?category=hoodies), so filter
    // links stay valid when the shopper switches language mid-browse.
    slugField(),
  ],
}
