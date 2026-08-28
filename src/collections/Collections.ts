import type { CollectionConfig } from 'payload'

import { slugField } from '../fields/slugField'
import { CACHE_TAGS, revalidateTags } from '../lib/cache'
import { AUTOPLAY_SECONDS, HOME_PRODUCT_LIMIT } from '../lib/collection-display'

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
 *   - Any collection can appear on the home page in one of four treatments —
 *     photo card, full-width banner, a grid of its products, or a carousel of
 *     them that can advance on its own. See `homeStyle` and
 *     `src/lib/collection-display.ts`.
 *
 * Every collection also has its own page at /[lang]/collections/<slug>, whether
 * or not it appears on the home page at all.
 *
 * None of it is required. A shop that never creates one gets exactly the home
 * page it had before this existed.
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
    defaultColumns: ['title', 'showOnHome', 'homeStyle', 'homeOrder', 'updatedAt'],
    group: { en: 'Shop', ar: 'المتجر' },
    description: {
      en: 'Groups of products you choose by hand, each with its own page. Tick “Show on the home page”, then pick how it appears there — a photo card, a full-width banner, a grid of its products, or a carousel of them. To put a collection’s products at the very top of the home page instead, pick it under Site Settings → Home page.',
      ar: 'مجموعات من المنتجات تختارها بنفسك، ولكل منها صفحة خاصة. فعّل «إظهارها في الصفحة الرئيسية» ثم اختر طريقة ظهورها — بطاقة مصوّرة، أو لافتة بعرض الصفحة، أو شبكة من منتجاتها، أو شريطًا متحركًا بها. ولوضع منتجات مجموعة في أعلى الصفحة الرئيسية تمامًا، اخترها من إعدادات الموقع ← الصفحة الرئيسية.',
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
          en: 'Gives this collection a place on the home page, in whichever treatment you pick below. Untick it and the collection and its page stay exactly where they are — only its place on the home page goes.',
          ar: 'يمنح هذه المجموعة موضعًا في الصفحة الرئيسية بالطريقة التي تختارها أدناه. وعند إلغاء التحديد تبقى المجموعة وصفحتها كما هما — يختفي موضعها في الصفحة الرئيسية فقط.',
        },
      },
    },
    {
      name: 'homeOrder',
      type: 'number',
      defaultValue: 100,
      label: { en: 'Order on the page', ar: 'الترتيب في الصفحة' },
      admin: {
        position: 'sidebar',
        condition: (data) => Boolean(data?.showOnHome),
        description: {
          en: 'Lower numbers come first. Ties fall back to whichever was updated most recently.',
          ar: 'الأرقام الأصغر تظهر أولًا. وعند التساوي تُعرض الأحدث تعديلًا أولًا.',
        },
      },
    },
    {
      name: 'homeStyle',
      type: 'select',
      defaultValue: 'card',
      label: { en: 'How to show it', ar: 'طريقة العرض' },
      options: [
        { label: { en: 'Photo card', ar: 'بطاقة مصوّرة' }, value: 'card' },
        { label: { en: 'Full-width banner', ar: 'لافتة بعرض الصفحة' }, value: 'banner' },
        { label: { en: 'Products in a grid', ar: 'المنتجات في شبكة' }, value: 'grid' },
        {
          label: { en: 'Products in a carousel', ar: 'المنتجات في شريط متحرك' },
          value: 'carousel',
        },
      ],
      admin: {
        position: 'sidebar',
        condition: (data) => Boolean(data?.showOnHome),
        description: {
          en: 'A photo card shares a row with the other cards and opens this collection’s page. A banner is the same thing given the whole width. The last two skip the photo and put the products themselves on the home page — a grid wraps onto as many rows as it needs, a carousel keeps them on one row that scrolls sideways.',
          ar: 'البطاقة المصوّرة تشارك الصف مع البطاقات الأخرى وتفتح صفحة هذه المجموعة. واللافتة هي البطاقة نفسها بعرض الصفحة كاملًا. أما الخياران الأخيران فيتجاوزان الصورة ويعرضان المنتجات مباشرة في الصفحة الرئيسية — الشبكة تتوزع على عدة صفوف، والشريط المتحرك يبقيها في صف واحد ينزلق أفقيًا.',
        },
      },
    },
    {
      name: 'homeProductLimit',
      type: 'number',
      min: HOME_PRODUCT_LIMIT.min,
      max: HOME_PRODUCT_LIMIT.max,
      defaultValue: HOME_PRODUCT_LIMIT.default,
      label: { en: 'How many products', ar: 'عدد المنتجات' },
      admin: {
        position: 'sidebar',
        step: 1,
        condition: (data) =>
          Boolean(data?.showOnHome) &&
          (data?.homeStyle === 'grid' || data?.homeStyle === 'carousel'),
        description: {
          en: 'The first few, in the order you arranged them above. The rest stay one tap away on the collection’s own page.',
          ar: 'أول عدد منها بالترتيب الذي رتّبته أعلاه. والباقي على بُعد ضغطة في صفحة المجموعة نفسها.',
        },
      },
    },
    {
      name: 'homeAutoplay',
      type: 'checkbox',
      defaultValue: true,
      label: { en: 'Move on its own', ar: 'التحرك تلقائيًا' },
      admin: {
        position: 'sidebar',
        condition: (data) => Boolean(data?.showOnHome) && data?.homeStyle === 'carousel',
        description: {
          en: 'The carousel advances by itself, and stops the moment somebody touches it, hovers it, or tabs into it — so it never moves out from under the person reading it. Shoppers who have asked their device to reduce motion get a still carousel they can scroll themselves, whatever this is set to.',
          ar: 'ينتقل الشريط تلقائيًا، ويتوقف فور لمسه أو مرور المؤشر عليه أو الانتقال إليه بلوحة المفاتيح — فلا يتحرك بعيدًا عمّن يقرأه. أما من ضبط جهازه على تقليل الحركة فيحصل على شريط ثابت يمرّره بنفسه مهما كان هذا الإعداد.',
        },
      },
    },
    {
      name: 'homeAutoplaySeconds',
      type: 'number',
      min: AUTOPLAY_SECONDS.min,
      max: AUTOPLAY_SECONDS.max,
      defaultValue: AUTOPLAY_SECONDS.default,
      label: { en: 'Seconds on each', ar: 'ثوانٍ لكل صفحة' },
      admin: {
        position: 'sidebar',
        step: 1,
        condition: (data) =>
          Boolean(data?.showOnHome) &&
          data?.homeStyle === 'carousel' &&
          Boolean(data?.homeAutoplay),
        description: {
          en: 'How long it rests before sliding on.',
          ar: 'المدة التي يتوقف فيها قبل الانتقال.',
        },
      },
    },
  ],
}
