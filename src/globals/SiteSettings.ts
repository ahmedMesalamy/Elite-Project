import type { DefaultValue, GlobalConfig } from 'payload'

import { type Dictionary, getDictionary, toLocale } from '@/i18n'
import { CACHE_TAGS, revalidateTags } from '@/lib/cache'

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
 * Rejects a link the browser would not follow off-site.
 *
 * Blank passes — every link in this global is optional. What fails is a bare
 * `www.facebook.com/x`, which renders as a *relative* href and sends visitors
 * to `/en/www.facebook.com/x`: a 404 on our own domain that nobody notices
 * until a customer reports it.
 */
const externalUrl = (value: unknown, { req }: { req?: { i18n?: { language?: string } } }) => {
  if (typeof value !== 'string' || value.trim() === '') return true
  if (/^https?:\/\/.+/i.test(value.trim())) return true
  return req?.i18n?.language === 'ar'
    ? 'يجب أن يبدأ الرابط بـ https:// وإلا فلن يفتح الصفحة الصحيحة.'
    : 'The link must start with https:// — without it the browser treats it as a page on this site.'
}

/**
 * One social link.
 *
 * Typed `text` rather than Payload's URL field so an editor can paste a bare
 * `instagram.com/...` without being rejected outright, then validated above.
 */
const socialField = (name: string, label: { en: string; ar: string }) =>
  ({
    name,
    type: 'text',
    label,
    validate: externalUrl,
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
  // Every page renders the header and footer from this global, so a stale copy
  // is visible site-wide rather than on one screen — drop the tag on save.
  hooks: {
    afterChange: [() => revalidateTags(CACHE_TAGS.siteSettings)],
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
            {
              name: 'showBrandNameWithLogo',
              type: 'checkbox',
              defaultValue: false,
              label: {
                en: 'Show the brand name next to the logo',
                ar: 'إظهار اسم العلامة التجارية بجانب الشعار',
              },
              admin: {
                // Only a question once a logo exists: with no logo the brand
                // name *is* the logo, and is always shown.
                condition: (data) => Boolean(data?.logo),
                description: {
                  en: 'Turn on when the logo is a symbol with no wording in it. Leave off when the logo already spells the name out, or the header will say it twice.',
                  ar: 'فعّله إذا كان الشعار رمزًا بلا كلمات. اتركه مغلقًا إذا كان الشعار يتضمن الاسم أصلًا، وإلا ظهر الاسم مرتين في الترويسة.',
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
            {
              name: 'heroImage',
              type: 'upload',
              relationTo: 'media',
              // Not localized, unlike the logo: a photograph carries no words,
              // so one upload serves both languages and asking for two would
              // only invite the Arabic slot to sit empty or drift out of date.
              label: { en: 'Hero image', ar: 'صورة الواجهة' },
              admin: {
                description: {
                  en: 'Optional. Leave empty and the hero is just the headline and sub-headline. A transparent PNG works well for the "behind the text" layout; a photograph suits the others.',
                  ar: 'اختياري. اتركه فارغًا فتظهر الواجهة بالعنوان والعنوان الفرعي فقط. صورة PNG شفافة تناسب خيار «خلف النص»، والصور الفوتوغرافية تناسب بقية الخيارات.',
                },
              },
            },
            {
              name: 'heroImagePosition',
              type: 'select',
              defaultValue: 'beside',
              label: { en: 'Where to put it', ar: 'موضع الصورة' },
              options: [
                { label: { en: 'Beside the text', ar: 'بجانب النص' }, value: 'beside' },
                {
                  label: { en: 'Full width, above the text', ar: 'بعرض كامل فوق النص' },
                  value: 'above',
                },
                {
                  label: { en: 'Full width, below the text', ar: 'بعرض كامل أسفل النص' },
                  value: 'below',
                },
                {
                  label: { en: 'Behind the text (banner)', ar: 'خلف النص (لافتة)' },
                  value: 'background',
                },
              ],
              admin: {
                // Nothing to place when there is no image, so the question is
                // not asked — a position saved against an empty upload is a
                // setting that silently does nothing.
                condition: (data) => Boolean(data?.heroImage),
                description: {
                  en: 'Beside the text stacks to image-then-text on a phone. Behind the text darkens the image so the headline stays readable over it.',
                  ar: 'خيار «بجانب النص» يتحول على الهاتف إلى صورة ثم نص. وخيار «خلف النص» يُعتِم الصورة قليلًا كي يبقى العنوان مقروءًا فوقها.',
                },
              },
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
            {
              name: 'creditUrl',
              type: 'text',
              label: { en: 'Credit link', ar: 'رابط المطوّر' },
              defaultValue: 'https://www.linkedin.com/in/ahmed-mesalamy/',
              validate: externalUrl,
              admin: {
                placeholder: 'https://',
                description: {
                  en: 'Where "Built By Ahmed Mesalamy" points, opposite the copyright. The wording itself is fixed; only the destination is editable. Clear the field and the line still shows, as plain text with no link.',
                  ar: 'وجهة السطر «Built By Ahmed Mesalamy» المقابل لحقوق النشر. النص نفسه ثابت، وما يمكن تعديله هو الوجهة فقط. امسح الحقل فيبقى السطر ظاهرًا كنص عادي بلا رابط.',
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
