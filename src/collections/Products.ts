import type { CollectionConfig } from 'payload'

import { CANONICAL_COLORS, canonicalColor } from '../lib/colors'
import { slugField } from '../fields/slugField'
import { CACHE_TAGS, revalidateTags } from '../lib/cache'

/** Admin-panel language, for validation messages staff actually read. */
const isArabic = (req: { i18n?: { language?: string } } | undefined) => req?.i18n?.language === 'ar'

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
  // Storefront reads of this collection are cached by tag (see
  // src/lib/cache.ts). Dropping the tag on write is what makes an edit in
  // the admin panel show on the next page view, rather than whenever the
  // backstop lifetime happens to expire.
  hooks: {
    afterChange: [() => revalidateTags(CACHE_TAGS.products)],
    afterDelete: [() => revalidateTags(CACHE_TAGS.products)],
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
      // A row so the two prices sit side by side in the admin — they are read
      // as a pair, and "was 1,999, now 1,299" is easier to check that way.
      // Rows are a layout device only; they add nothing to the database.
      type: 'row',
      fields: [
        {
          name: 'price',
          type: 'number',
          required: true,
          min: 0,
          label: { en: 'Price', ar: 'السعر' },
          admin: {
            description: {
              en: 'What the customer pays today. This is the only price the checkout ever charges.',
              ar: 'ما يدفعه العميل اليوم. هذا هو السعر الوحيد الذي تتم المحاسبة عليه.',
            },
          },
        },
        {
          name: 'compareAtPrice',
          type: 'number',
          min: 0,
          label: { en: 'Was (before discount)', ar: 'السعر قبل الخصم' },
          // Deliberately never used for charging — see the storefront's
          // ProductPrice component. It exists to be struck through next to the
          // price above, so a sale reads as a sale.
          validate: (
            value: unknown,
            {
              siblingData,
              req,
            }: {
              siblingData?: Partial<{ price: unknown }>
              req?: { i18n?: { language?: string } }
            },
          ) => {
            if (value === null || value === undefined || value === '') return true
            const was = Number(value)
            const now = Number(siblingData?.price)
            if (!Number.isFinite(was) || !Number.isFinite(now)) return true
            // A "was" price at or below the current one is not a discount; it
            // would render as a strike-through claiming the shopper saved
            // nothing, or lost money.
            if (was <= now) {
              return isArabic(req)
                ? 'السعر قبل الخصم يجب أن يكون أعلى من السعر الحالي، وإلا فليس هناك خصم.'
                : 'The "was" price must be higher than the current price, otherwise there is no discount to show.'
            }
            return true
          },
          admin: {
            description: {
              en: 'Optional. Shown struck through beside the price, to mark a sale. Leave blank when the product is not discounted.',
              ar: 'اختياري. يظهر مشطوبًا بجانب السعر للدلالة على التخفيض. اتركه فارغًا إذا لم يكن المنتج مخفّضًا.',
            },
          },
        },
      ],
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
      required: true,
      minRows: 1,
      // This validator carries the emptiness check itself. Neither `required`
      // nor `minRows` rejected a product saved with no variants at all — such
      // products reached the storefront with nothing to buy — and supplying a
      // custom `validate` replaces Payload's built-in checks outright, so the
      // two attributes above are documentation, not enforcement.
      //
      // It also rejects two rows sharing a size and colour: they collapse into
      // one cart line (same line id), so the second row's stock silently
      // governs the first, which surfaces much later as a checkout bug.
      validate: (value: unknown, { req }: { req?: { i18n?: { language?: string } } }) => {
        if (!Array.isArray(value) || value.length === 0) {
          return isArabic(req)
            ? 'أضف صفًا واحدًا على الأقل. المنتج بلا نسخ لا يمكن شراؤه من المتجر.'
            : 'Add at least one row. A product with no variants cannot be bought on the storefront.'
        }
        const seen = new Set<string>()
        for (const variant of value) {
          const row = variant as { size?: string; color?: string }
          if (!row?.size || !row?.color) continue
          const key = `${row.size}:${row.color.trim().toLowerCase()}`
          if (seen.has(key)) {
            return isArabic(req)
              ? `تكرار: يوجد أكثر من صف بالمقاس ${row.size.toUpperCase()} واللون ${row.color}. ادمج الصفين في صف واحد.`
              : `Duplicate variant: more than one row has size ${row.size.toUpperCase()} in ${row.color}. Merge them into a single row.`
          }
          seen.add(key)
        }
        return true
      },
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
              // Left as free text rather than a select so the colours already
              // stored stay editable, but validated against the same list a
              // select would offer — a typo used to save happily and then show
              // up on the storefront as an untranslated word beside a blank
              // grey swatch.
              hooks: {
                // Fold casing onto one spelling before it is stored, so the
                // colour filter can't list "Black" and "black" separately.
                beforeValidate: [
                  ({ value }) =>
                    typeof value === 'string' ? (canonicalColor(value) ?? value.trim()) : value,
                ],
              },
              validate: (value: unknown, { req }: { req?: { i18n?: { language?: string } } }) => {
                if (typeof value !== 'string' || value.length === 0) return true // `required` covers this
                if (canonicalColor(value)) return true
                return isArabic(req)
                  ? `لون غير معروف: «${value}». الألوان المتاحة: ${CANONICAL_COLORS.join('، ')}.`
                  : `Unknown colour "${value}". Available colours: ${CANONICAL_COLORS.join(', ')}.`
              },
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
