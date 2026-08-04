import type { CollectionConfig } from 'payload'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: { en: 'Media file', ar: 'ملف وسائط' },
    plural: { en: 'Media', ar: 'الوسائط' },
  },
  access: {
    read: () => true,
  },
  fields: [
    {
      name: 'alt',
      type: 'text',
      required: true,
      localized: true, // screen readers should hear the shopper's language
      label: { en: 'Alt text', ar: 'النص البديل' },
      admin: {
        description: {
          en: 'Describes the image for screen readers and for when it fails to load.',
          ar: 'يصف الصورة لقارئات الشاشة وعند تعذّر تحميلها.',
        },
      },
    },
  ],
  upload: true,
}
