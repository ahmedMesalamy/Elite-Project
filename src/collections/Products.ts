import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slugField'

export const Products: CollectionConfig = {
  slug: 'products',
  labels: {
    singular: { en: 'Product', ar: 'منتج' },
    plural: { en: 'Products', ar: 'المنتجات' },
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'price', 'updatedAt'],
    group: { en: 'Shop', ar: 'المتجر' },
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
      label: { en: 'Title', ar: 'الاسم' },
    },
    // Not localized on purpose: a product keeps a single URL in every language
    // (/en/products/x and /ar/products/x), so switching language on a product
    // page lands on the same product rather than a 404.
    slugField(),
    {
      name: 'description',
      type: 'textarea',
      localized: true,
      label: { en: 'Description', ar: 'الوصف' },
      admin: {
        description: {
          en: 'Shown on the product page. Plain text for now.',
          ar: 'يظهر في صفحة المنتج. نص عادي في الوقت الحالي.',
        },
      },
    },
    {
      name: 'price',
      type: 'number',
      required: true,
      min: 0,
      label: { en: 'Price', ar: 'السعر' },
      admin: {
        description: {
          en: 'Price in USD (e.g. 29.99). We revisit currency units when we add Stripe.',
          ar: 'السعر بالدولار الأمريكي (مثال: 29.99).',
        },
      },
    },
    {
      name: 'images',
      type: 'upload',
      relationTo: 'media',
      hasMany: true, // a product can have several photos
      required: true,
      label: { en: 'Images', ar: 'الصور' },
      admin: {
        description: {
          en: 'Product photos. The first image is used as the main thumbnail.',
          ar: 'صور المنتج. تُستخدم الصورة الأولى كصورة مصغّرة رئيسية.',
        },
      },
    },
    {
      name: 'categories',
      type: 'relationship',
      relationTo: 'categories',
      hasMany: true, // a product can belong to more than one category
      label: { en: 'Categories', ar: 'الفئات' },
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'variants',
      type: 'array',
      minRows: 1,
      label: { en: 'Variants', ar: 'النسخ' },
      // `label` names the section; `labels` names each row inside it.
      labels: {
        singular: { en: 'Variant', ar: 'نسخة' },
        plural: { en: 'Variants', ar: 'النسخ' },
      },
      admin: {
        description: {
          en: 'Each row is one buyable size/color combination with its own stock count.',
          ar: 'كل صف هو توليفة مقاس/لون قابلة للشراء ولها رصيد مخزون خاص بها.',
        },
      },
      fields: [
        {
          type: 'row', // lay size + color side by side in the admin UI
          fields: [
            {
              name: 'size',
              type: 'select',
              required: true,
              label: { en: 'Size', ar: 'المقاس' },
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
              label: { en: 'Color', ar: 'اللون' },
              admin: {
                description: {
                  en: 'Canonical English name, e.g. Black, White, Navy. Kept unlocalized so filters, cart lines and Stripe all agree on one value — the storefront translates it for display (see src/i18n/dictionaries).',
                  ar: 'الاسم الإنجليزي المعتمد، مثل Black أو White أو Navy. يبقى بلا ترجمة كي تتفق عوامل التصفية وسطور السلة وStripe على قيمة واحدة — والمتجر يترجمه عند العرض (انظر src/i18n/dictionaries).',
                },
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
              label: { en: 'Stock', ar: 'المخزون' },
              admin: {
                description: {
                  en: 'Units available for this size/color.',
                  ar: 'عدد القطع المتاحة لهذا المقاس واللون.',
                },
              },
            },
            {
              name: 'sku',
              type: 'text',
              label: { en: 'SKU', ar: 'رمز المنتج' },
              admin: {
                description: {
                  en: 'Optional stock-keeping unit / product code.',
                  ar: 'رمز تخزين اختياري للمنتج.',
                },
              },
            },
          ],
        },
      ],
    },
  ],
}
