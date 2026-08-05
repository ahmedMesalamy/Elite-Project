import type { DefaultValue, GlobalConfig } from 'payload'

import { type Dictionary, getDictionary, toLocale } from '@/i18n'

/**
 * Seeds a localized field with the copy that used to be hard-coded in the
 * storefront dictionaries.
 *
 * Payload calls `defaultValue` once per locale, passing the locale being
 * edited, so opening Site Settings in English shows the English wording and
 * switching to العربية shows the Arabic one — the editor starts from the real
 * text instead of an empty box. Once saved, whatever they typed wins; the
 * dictionaries stay behind only as the storefront's last-resort fallback
 * (see `src/lib/site-settings.ts`).
 */
const fromDictionary =
  (pick: (dict: Dictionary) => string): DefaultValue =>
  ({ locale }) =>
    pick(getDictionary(toLocale(locale)))

/**
 * One social link.
 *
 * Typed `text` rather than Payload's URL field so an editor can paste a bare
 * `instagram.com/...` without being rejected, but validated to something the
 * browser will actually follow: a stored `www.facebook.com/x` renders as a
 * relative link and sends shoppers to `/en/www.facebook.com/x`, a 404 nobody
 * notices until a customer reports it.
 */
const socialField = (name: string, label: { en: string; ar: string }) =>
  ({
    name,
    type: 'text',
    label,
    validate: (value: unknown, { req }: { req?: { i18n?: { language?: string } } }) => {
      if (typeof value !== 'string' || value.trim() === '') return true // optional
      if (/^https?:\/\/.+/i.test(value.trim())) return true
      return req?.i18n?.language === 'ar'
        ? 'يجب أن يبدأ الرابط بـ https:// وإلا فلن يفتح الصفحة الصحيحة.'
        : 'The link must start with https:// — without it the browser treats it as a page on this site.'
    },
    admin: {
      placeholder: 'https://',
    },
  }) as const

/**
 * Every piece of site-wide copy the storefront renders outside of a product:
 * the logo and brand name, the announcement bar, the home page hero, the
 * footer tagline and the SEO metadata.
 *
 * A Payload *global* rather than a collection because there is exactly one of
 * it. Every text field is `localized: true`, so each one holds an English and
 * an Arabic value and the admin panel grows the locale switcher for it.
 */
export const SiteSettings: GlobalConfig = {
  slug: 'site-settings',
  label: {
    en: 'Site settings',
    ar: 'إعدادات الموقع',
  },
  admin: {
    group: {
      en: 'Site',
      ar: 'الموقع',
    },
  },
  access: {
    // The storefront reads this on every page render, signed in or not.
    read: () => true,
  },
  fields: [
    {
      // Unnamed tabs: purely an admin-panel grouping, so the fields below stay
      // flat (`brandName`, not `branding.brandName`) in the API and database.
      type: 'tabs',
      tabs: [
        {
          label: { en: 'Branding', ar: 'الهوية' },
          fields: [
            {
              name: 'brandName',
              type: 'text',
              localized: true,
              label: { en: 'Brand name', ar: 'اسم العلامة التجارية' },
              defaultValue: fromDictionary((dict) => dict.common.brand),
              admin: {
                description: {
                  en: 'Shown in the header and footer whenever no logo is uploaded.',
                  ar: 'يظهر في الترويسة والتذييل عندما لا يكون هناك شعار مرفوع.',
                },
              },
            },
            {
              name: 'logo',
              type: 'upload',
              relationTo: 'media',
              // Localized so an Arabic wordmark can replace the Latin one.
              // With `fallback: true` in the config, leaving the Arabic slot
              // empty simply reuses the English logo.
              localized: true,
              label: { en: 'Logo', ar: 'الشعار' },
              admin: {
                description: {
                  en: 'Replaces the brand name in the header and the footer. Transparent PNG or SVG works best. Upload a separate file per language, or leave Arabic empty to reuse the English one.',
                  ar: 'يحل محل اسم العلامة التجارية في الترويسة والتذييل. يُفضّل استخدام PNG شفاف أو SVG. ارفع ملفًا لكل لغة، أو اترك العربية فارغة لاستخدام الشعار الإنجليزي.',
                },
              },
            },
          ],
        },
        {
          label: { en: 'Announcement bar', ar: 'شريط الإعلان' },
          fields: [
            {
              name: 'announcementEnabled',
              type: 'checkbox',
              defaultValue: true,
              label: { en: 'Show the announcement bar', ar: 'إظهار شريط الإعلان' },
            },
            {
              name: 'announcementText',
              type: 'text',
              localized: true,
              label: { en: 'Announcement text', ar: 'نص الإعلان' },
              defaultValue: fromDictionary((dict) => dict.announcement),
              admin: {
                condition: (data) => Boolean(data?.announcementEnabled),
                description: {
                  en: 'The thin dark strip above the header.',
                  ar: 'الشريط الداكن الرفيع أعلى الترويسة.',
                },
              },
            },
          ],
        },
        {
          label: { en: 'Home page', ar: 'الصفحة الرئيسية' },
          fields: [
            {
              name: 'heroEyebrow',
              type: 'text',
              localized: true,
              label: { en: 'Eyebrow', ar: 'النص التمهيدي' },
              defaultValue: fromDictionary((dict) => dict.home.eyebrow),
              admin: {
                description: {
                  en: 'The small uppercase line above the headline, e.g. “New Season”.',
                  ar: 'السطر الصغير فوق العنوان الرئيسي، مثل «موسم جديد».',
                },
              },
            },
            {
              name: 'heroHeading',
              type: 'text',
              localized: true,
              label: { en: 'Headline', ar: 'العنوان الرئيسي' },
              defaultValue: fromDictionary((dict) => dict.home.heading),
            },
            {
              name: 'heroSubheading',
              type: 'textarea',
              localized: true,
              label: { en: 'Sub-headline', ar: 'العنوان الفرعي' },
              defaultValue: fromDictionary((dict) => dict.home.subheading),
            },
          ],
        },
        {
          label: { en: 'Footer', ar: 'التذييل' },
          fields: [
            {
              name: 'footerTagline',
              type: 'textarea',
              localized: true,
              label: { en: 'Tagline', ar: 'الشعار النصي' },
              defaultValue: fromDictionary((dict) => dict.footer.tagline),
              admin: {
                description: {
                  en: 'The short line under the brand name in the footer.',
                  ar: 'السطر القصير أسفل اسم العلامة التجارية في التذييل.',
                },
              },
            },
            {
              name: 'footerCopyright',
              type: 'text',
              localized: true,
              label: { en: 'Copyright line', ar: 'سطر حقوق النشر' },
              // The year has to stay automatic — a hard-coded one silently goes
              // stale every January — and the brand name already lives one tab
              // over, so the field takes placeholders instead of literal text.
              defaultValue: fromDictionary((dict) => dict.footer.rights('{year}', '{brand}')),
              admin: {
                description: {
                  en: 'The bottom line of the footer. {year} becomes the current year and {brand} becomes the brand name above, so the line stays correct without editing it again.',
                  ar: 'السطر الأخير في التذييل. تتحول {year} إلى السنة الحالية و{brand} إلى اسم العلامة التجارية أعلاه، فيبقى السطر صحيحًا دون تعديله من جديد.',
                },
              },
            },
          ],
        },
        {
          label: { en: 'Social', ar: 'التواصل الاجتماعي' },
          description: {
            en: 'Each link appears as an icon in the footer. Leave one blank and its icon is not shown at all, rather than linking nowhere.',
            ar: 'يظهر كل رابط كأيقونة في التذييل. اترك أي حقل فارغًا فلن تظهر أيقونته إطلاقًا، بدلًا من رابط لا يؤدي إلى شيء.',
          },
          fields: [
            // Not localized: a page has one address whatever language the
            // storefront is being read in.
            socialField('facebookUrl', { en: 'Facebook page', ar: 'صفحة فيسبوك' }),
            socialField('instagramUrl', { en: 'Instagram profile', ar: 'حساب إنستغرام' }),
            socialField('tiktokUrl', { en: 'TikTok profile', ar: 'حساب تيك توك' }),
          ],
        },
        {
          label: { en: 'SEO', ar: 'تحسين محركات البحث' },
          fields: [
            {
              name: 'metaTitle',
              type: 'text',
              localized: true,
              label: { en: 'Browser / search title', ar: 'عنوان المتصفح والبحث' },
              defaultValue: fromDictionary((dict) => dict.meta.title),
              admin: {
                description: {
                  en: 'Shown in the browser tab and as the headline in search results.',
                  ar: 'يظهر في تبويب المتصفح وكعنوان في نتائج البحث.',
                },
              },
            },
            {
              name: 'metaDescription',
              type: 'textarea',
              localized: true,
              label: { en: 'Search description', ar: 'وصف البحث' },
              defaultValue: fromDictionary((dict) => dict.meta.description),
              admin: {
                description: {
                  en: 'The summary under the title in search results. Around 150 characters.',
                  ar: 'الملخص أسفل العنوان في نتائج البحث. حوالي 150 حرفًا.',
                },
              },
            },
          ],
        },
      ],
    },
  ],
}
