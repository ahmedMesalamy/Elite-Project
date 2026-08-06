import type { CollectionConfig } from 'payload'
import { CACHE_TAGS, revalidateTags } from '../lib/cache'

export const Media: CollectionConfig = {
  slug: 'media',
  labels: {
    singular: { en: 'Media file', ar: 'ملف وسائط' },
    plural: { en: 'Media', ar: 'الوسائط' },
  },
  access: {
    read: () => true,
  },
  // Storefront reads of this collection are cached by tag (see
  // src/lib/cache.ts). Dropping the tag on write is what makes an edit in
  // the admin panel show on the next page view, rather than whenever the
  // backstop lifetime happens to expire.
  hooks: {
    afterChange: [() => revalidateTags(CACHE_TAGS.media)],
    afterDelete: [() => revalidateTags(CACHE_TAGS.media)],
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
