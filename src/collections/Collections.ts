import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slugField'
import { CACHE_TAGS, revalidateTags } from '../lib/cache'

/**
 * Hand-picked groups of products — "Best sellers", "Summer sale", "New in".
 *
 * Deliberately not the same thing as a Category, and worth being clear about
 * the difference before adding either. A category is what a product *is*, it
 * belongs to exactly the products that fit it, and every product wants one. A
 * collection is what the shop wants to *say* this week: the membership is
 * chosen by hand, the order is chosen by hand, it can hold six products or
 * sixty, and next month it can hold none and be switched off. That is why this
 * has an image and a subtitle and categories do not — a collection is a piece
 * of marketing with a page behind it.
 *
 * Two places pick these up, both from Site Settings → Home page or from the
 * checkbox below:
 *
 *   - One collection's products can lead the home page, above the catalogue.
 *   - Any collection can put a photo card on the home page linking to its own
 *     page at /[lang]/collections/<slug>.
 *
 * Neither is required. A shop that never creates one gets exactly the home page
 * it had before this existed.
 */
export const Collections: CollectionConfig = {
  slug: 'collections',
  // The order the home page shows the banners in, so an editor arranging them
  // is reading the list in the arrangement they are setting.
  defaultSort: 'homeOrder',
  labels: {
    singular: { en: 'Collection', ar: 'مجموعة' },
    plural: { en: 'Collections', ar: 'المجموعات' },
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'showOnHome', 'homeOrder', 'updatedAt'],
    group: { en: 'Shop', ar: 'المتجر' },
    description: {
      en: 'Groups of products you choose by hand, each with its own page. Tick “Show on the home page” to give one a photo card there. To put a collection’s products at the top of the home page instead, pick it under Site Settings → Home page.',
      ar: 'مجموعات من المنتجات تختارها بنفسك، ولكل منها صفحة خاصة. فعّل «إظهارها في الصفحة الرئيسية» لتظهر ببطاقة مصوّرة هناك. ولوضع منتجات مجموعة في أعلى الصفحة الرئيسية، اخترها من إعدادات الموقع ← الصفحة الرئيسية.',
    },
  },
  access: {
    // The storefront reads these without anyone being logged in.
    read: () => true,
    create: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
    update: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
    delete: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
  },
  // Storefront reads are cached by tag (see src/lib/cache.ts); dropping it on
  // write is what puts a re-ordered collection on the next page view rather
  // than whenever the backstop lifetime happens to expire.
  hooks: {
    afterChange: [() => revalidateTags(CACHE_TAGS.collections)],
    afterDelete: [() => revalidateTags(CACHE_TAGS.collections)],
  },
  fields: [
    {
      name: 'title',
      type: 'text',
      required: true,
      localized: true,
      label: { en: 'Title', ar: 'الاسم' },
      admin: {
        description: {
          en: 'Printed on the photo card and at the top of the collection’s own page — “Best sellers”, “Summer sale”.',
          ar: 'يظهر على البطاقة المصوّرة وفي أعلى صفحة المجموعة — «الأكثر مبيعًا»، «تخفيضات الصيف».',
        },
      },
    },
    // Not localized, like products and categories: one collection keeps one URL
    // in both languages, so switching language on its page stays on it.
    slugField(),
    {
      name: 'subtitle',
      type: 'textarea',
      localized: true,
      label: { en: 'Short description', ar: 'وصف مختصر' },
      admin: {
        description: {
          en: 'Optional. One line under the title, on the card and on the page. Keep it short — on the card it sits over the photo.',
          ar: 'اختياري. سطر واحد تحت الاسم على البطاقة وفي الصفحة. اجعله قصيرًا — فهو يظهر فوق الصورة في البطاقة.',
        },
      },
    },
    {
      name: 'image',
      type: 'upload',
      relationTo: 'media',
      // Not localized, for the same reason the hero image is not: a photograph
      // carries no words, and a second slot would only sit empty.
      label: { en: 'Photo', ar: 'الصورة' },
      admin: {
        description: {
          en: 'The picture on the home-page card, and the banner across the top of the collection’s page. Landscape works best. Without one the card is type on a plain panel, which is a deliberate fallback rather than a broken layout.',
          ar: 'الصورة التي تظهر على بطاقة الصفحة الرئيسية، وكذلك أعلى صفحة المجموعة. الصور العرضية أنسب. وبدون صورة تظهر البطاقة كنص على خلفية سادة — وهو بديل مقصود لا خلل في التصميم.',
        },
      },
    },
    {
      name: 'products',
      type: 'relationship',
      relationTo: 'products',
      hasMany: true,
      label: { en: 'Products', ar: 'المنتجات' },
      admin: {
        description: {
          en: 'Pick them in the order you want them shown — drag to rearrange. An empty collection still gets a page, so a card can be put up before the products are chosen.',
          ar: 'اخترها بالترتيب الذي تريد عرضه — اسحبها لإعادة الترتيب. المجموعة الفارغة تظل لها صفحة، فيمكن نشر البطاقة قبل اختيار المنتجات.',
        },
      },
    },
    {
      name: 'showOnHome',
      type: 'checkbox',
      defaultValue: false,
      label: { en: 'Show on the home page', ar: 'إظهارها في الصفحة الرئيسية' },
      admin: {
        position: 'sidebar',
        description: {
          en: 'Puts a photo card for this collection on the home page, which opens its page when tapped. Untick it and the collection and its page stay exactly where they are — only the card goes.',
          ar: 'يضع بطاقة مصوّرة لهذه المجموعة في الصفحة الرئيسية تفتح صفحتها عند الضغط عليها. وعند إلغاء التحديد تبقى المجموعة وصفحتها كما هما — تختفي البطاقة فقط.',
        },
      },
    },
    {
      name: 'homeOrder',
      type: 'number',
      defaultValue: 100,
      label: { en: 'Card order', ar: 'ترتيب البطاقة' },
      admin: {
        position: 'sidebar',
        condition: (data) => Boolean(data?.showOnHome),
        description: {
          en: 'Lower numbers come first. Ties fall back to whichever was updated most recently.',
          ar: 'الأرقام الأصغر تظهر أولًا. وعند التساوي تُعرض الأحدث تعديلًا أولًا.',
        },
      },
    },
  ],
}
