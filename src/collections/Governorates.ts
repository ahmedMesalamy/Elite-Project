import type { CollectionConfig } from 'payload'

import { CACHE_TAGS, revalidateTags } from '../lib/cache'

/**
 * Where the shop delivers inside Egypt, and what each destination costs.
 *
 * One row per governorate. The checkout shows the enabled ones in a dropdown,
 * and the fee on the row the shopper picks is what gets added to their order —
 * so raising delivery to Aswan is an edit here, not a deploy.
 *
 * This replaces nothing: the flat rate in Site Settings → Offers is still the
 * fallback for an order with no governorate on it (an older Stripe order, or a
 * row an editor has blanked), and the free-delivery offer still overrides both
 * once the goods reach its threshold. See `src/lib/promotions.ts` for the order
 * those three rules are applied in.
 */
export const Governorates: CollectionConfig = {
  slug: 'governorates',
  // Same order the shopper sees in the dropdown, so an editor comparing fees is
  // reading the list they are actually pricing.
  defaultSort: 'sortOrder',
  labels: {
    singular: { en: 'Governorate', ar: 'محافظة' },
    plural: { en: 'Governorates', ar: 'المحافظات' },
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'deliveryFee', 'estimate', 'enabled'],
    group: { en: 'Shop', ar: 'المتجر' },
    description: {
      en: 'The delivery charge on each row is added to any order sent there. Switch a governorate off to stop offering delivery to it — the checkout then hides it entirely rather than quoting a price the shop cannot honour.',
      ar: 'تُضاف رسوم التوصيل في كل صف إلى أي طلب يُرسل إلى تلك المحافظة. أوقف تفعيل محافظة لإيقاف التوصيل إليها — عندها تختفي من صفحة إتمام الطلب بدل عرض سعر لا يستطيع المتجر الالتزام به.',
    },
  },
  access: {
    // The checkout has to read these before anyone signs in.
    read: () => true,
    create: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
    update: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
    delete: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
  },
  // Storefront reads are cached by tag (see src/lib/cache.ts); dropping the tag
  // on write is what puts a changed fee on the next checkout rather than
  // whenever the backstop lifetime happens to expire.
  hooks: {
    afterChange: [() => revalidateTags(CACHE_TAGS.governorates)],
    afterDelete: [() => revalidateTags(CACHE_TAGS.governorates)],
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'name',
          type: 'text',
          required: true,
          localized: true,
          label: { en: 'Governorate', ar: 'المحافظة' },
          admin: {
            description: {
              en: 'Shown in the checkout dropdown, in the shopper’s language.',
              ar: 'يظهر في قائمة إتمام الطلب بلغة المتسوّق.',
            },
          },
        },
        {
          name: 'code',
          type: 'text',
          required: true,
          unique: true,
          index: true,
          label: { en: 'Code', ar: 'الرمز' },
          admin: {
            description: {
              en: 'A permanent identifier, e.g. “cairo”. Orders record it alongside the name so a past order still says where it went after the name is edited. Leave it alone once orders exist.',
              ar: 'معرّف ثابت مثل «cairo». تسجّله الطلبات مع الاسم حتى يظل الطلب القديم يوضّح وجهته بعد تعديل الاسم. لا تغيّره بعد وجود طلبات.',
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'deliveryFee',
          type: 'number',
          required: true,
          min: 0,
          defaultValue: 0,
          label: { en: 'Delivery charge', ar: 'رسوم التوصيل' },
          admin: {
            description: {
              en: 'In the same currency as your product prices. Set 0 to deliver here for free.',
              ar: 'بنفس عملة أسعار منتجاتك. اضبطها على 0 للتوصيل مجانًا إلى هنا.',
            },
          },
        },
        {
          name: 'estimate',
          type: 'text',
          localized: true,
          label: { en: 'Delivery time', ar: 'مدة التوصيل' },
          admin: {
            description: {
              en: 'Optional, free text — “2–3 working days”. Shown under the dropdown once this governorate is picked, and repeated on both order emails.',
              ar: 'اختياري ونص حر — «٢-٣ أيام عمل». يظهر أسفل القائمة بعد اختيار المحافظة، ويتكرر في رسالتي الطلب.',
            },
          },
        },
        {
          name: 'sortOrder',
          type: 'number',
          defaultValue: 100,
          label: { en: 'Sort order', ar: 'ترتيب العرض' },
          admin: {
            description: {
              en: 'Lower numbers come first in the dropdown. Ties fall back to alphabetical.',
              ar: 'الأرقام الأصغر تظهر أولًا في القائمة. عند التساوي يكون الترتيب أبجديًا.',
            },
          },
        },
      ],
    },
    {
      name: 'enabled',
      type: 'checkbox',
      defaultValue: true,
      label: { en: 'Deliver here', ar: 'التوصيل إلى هنا' },
      admin: {
        position: 'sidebar',
        description: {
          en: 'Unticked, this governorate disappears from the checkout dropdown. Orders already placed to it are untouched.',
          ar: 'عند إلغاء التحديد تختفي هذه المحافظة من قائمة إتمام الطلب. لا تتأثر الطلبات السابقة إليها.',
        },
      },
    },
  ],
}
