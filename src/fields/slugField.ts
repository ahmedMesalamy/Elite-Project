import type { Field } from 'payload'

// Turns "Blue Denim Jacket" into "blue-denim-jacket".
//
// The character class is Unicode-aware (\p{L} = any letter, \p{N} = any number)
// rather than \w, which only covers A-Z0-9_. With \w, a title typed in the
// Arabic locale — "جاكيت دنيم" — would have every character stripped and the
// required slug would come out empty; \p{L} keeps it as "جاكيت-دنيم".
const slugify = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}\s_-]/gu, '') // drop punctuation, keep letters in any script
    .replace(/[\s_-]+/g, '-') // collapse spaces/underscores into a single dash
    .replace(/^-+|-+$/g, '') // trim leading/trailing dashes

/**
 * A reusable "slug" field used for URLs (e.g. /products/blue-denim-jacket).
 *
 * If you leave it blank in the admin panel, a `beforeValidate` hook auto-fills
 * it from the `source` field (defaults to "title") right before saving.
 * It's marked `unique` so two documents can't share the same URL.
 *
 * Note the slug itself is not localized: one document has one slug shared by
 * every language, so /en/products/x and /ar/products/x resolve to the same
 * product. Whichever locale the document is first created in supplies the
 * generated value; edit it by hand in the sidebar to override.
 */
export const slugField = (source = 'title'): Field => ({
  name: 'slug',
  type: 'text',
  required: true,
  unique: true,
  index: true,
  label: { en: 'Slug', ar: 'المعرّف في الرابط' },
  admin: {
    position: 'sidebar',
    description: {
      en: 'Used in the page URL. Leave blank to auto-generate from the title.',
      ar: 'يُستخدم في رابط الصفحة. اتركه فارغًا ليُولَّد تلقائيًا من الاسم.',
    },
  },
  hooks: {
    beforeValidate: [
      ({ value, data }) => {
        // If a slug was typed, normalise it; otherwise derive one from the source field.
        if (typeof value === 'string' && value.length > 0) return slugify(value)
        const sourceValue = data?.[source]
        if (typeof sourceValue === 'string') return slugify(sourceValue)
        return value
      },
    ],
  },
})
