import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slugField'

export const Products: CollectionConfig = {
  slug: 'products',
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'price', 'updatedAt'],
    group: 'Shop',
  },
  access: {
    // Anyone can read products (this is a public storefront). Only logged-in
    // admins can create/update/delete — that's Payload's default for those.
    read: () => true,
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true, // one title per language
    },
    // Not localized on purpose: a product keeps a single URL in every language
    // (/en/products/x and /ar/products/x), so switching language on a product
    // page lands on the same product rather than a 404.
    slugField(),
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      admin: {
        description: 'Shown on the product page. Plain text for now.',
      },
    },
    {
      name: 'price',
      type: 'number',
      required: true,
      min: 0,
      admin: {
        description: 'Price in USD (e.g. 29.99). We revisit currency units when we add Stripe.',
      },
    },
    {
      name: 'images',
      type: 'upload',
      relationTo: 'media',
      hasMany: true, // a product can have several photos
      required: true,
      admin: {
        description: 'Product photos. The first image is used as the main thumbnail.',
      },
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true, // a product can belong to more than one category
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'variants',
      type: 'array',
      label: 'Variants',
      minRows: 1,
      labels: {
        singular: 'Variant',
        plural: 'Variants',
      },
      admin: {
        description:
          'Each row is one buyable size/color combination with its own stock count.',
      },
      fields: [
        {
          type: 'row', // lay size + color side by side in the admin UI
          fields: [
            {
              name: 'size',
              type: 'select',
              required: true,
              options: [
                { label: 'XS', value: 'xs' },
                { label: 'S', value: 's' },
                { label: 'M', value: 'm' },
                { label: 'L', value: 'l' },
                { label: 'XL', value: 'xl' },
                { label: 'XXL', value: 'xxl' },
              ],
            },
            {
              name: 'color',
              type: 'text',
              required: true,
              admin: {
                description:
                  'Canonical English name, e.g. Black, White, Navy. Kept unlocalized so filters, cart lines and Stripe all agree on one value — the storefront translates it for display (see src/i18n/dictionaries).',
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'stock',
              type: 'number',
              required: true,
              defaultValue: 0,
              min: 0,
              admin: {
                description: 'Units available for this size/color.',
              },
            },
            {
              name: 'sku',
              type: 'text',
              admin: {
                description: 'Optional stock-keeping unit / product code.',
              },
            },
          ],
        },
      ],
    },
  ],
}
