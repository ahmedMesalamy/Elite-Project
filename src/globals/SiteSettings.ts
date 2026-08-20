import type { DefaultValue, Field, GlobalConfig } from 'payload'

import { type Dictionary, getDictionary, toLocale } from '@/i18n'
import { CACHE_TAGS, revalidateTags } from '@/lib/cache'
import {
  BANNER_ACCENTS,
  BANNER_PLACEMENTS,
  BANNER_STYLES,
  type BannerAccent,
  type BannerPlacement,
  type BannerStyle,
  OFFER_DEFAULTS,
} from '@/lib/promotions'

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

/** A bilingual label, as every option and field in this file carries. */
type Label = { en: string; ar: string }

/**
 * Turns one of the promotion unions into Payload select options.
 *
 * The labels come from a `Record` keyed by the union, so adding a style to
 * `BANNER_STYLES` and forgetting to name it here fails the build rather than
 * shipping a dropdown with a blank row in it.
 */
const optionsFrom = <T extends string>(values: readonly T[], labels: Record<T, Label>) =>
  values.map((value) => ({ value, label: labels[value] }))

const BANNER_STYLE_LABELS: Record<BannerStyle, Label> = {
  strip: { en: 'Slim bar', ar: 'شريط رفيع' },
  gradient: { en: 'Gradient band', ar: 'شريط متدرّج' },
  card: { en: 'Highlight card', ar: 'بطاقة بارزة' },
  ribbon: { en: 'Centred ribbon', ar: 'شارة في المنتصف' },
  ticker: { en: 'Scrolling ticker', ar: 'شريط متحرّك' },
  popup: { en: 'Corner popup', ar: 'نافذة منبثقة في الزاوية' },
}

const BANNER_ACCENT_LABELS: Record<BannerAccent, Label> = {
  amber: { en: 'Amber', ar: 'كهرماني' },
  emerald: { en: 'Emerald', ar: 'زمرّدي' },
  rose: { en: 'Rose', ar: 'وردي' },
  violet: { en: 'Violet', ar: 'بنفسجي' },
  ink: { en: 'Ink', ar: 'حبري' },
}

const BANNER_PLACEMENT_LABELS: Record<BannerPlacement, Label> = {
  everywhere: { en: 'Every page', ar: 'كل الصفحات' },
  bag: { en: 'The bag page only', ar: 'صفحة الحقيبة فقط' },
}

/**
 * The three appearance controls every offer banner gets.
 *
 * Kept as a factory rather than written twice because the two offers run at the
 * same time and are read at a glance: if one shop's banners are configured from
 * a different set of choices than the other's, the pair stops looking designed.
 *
 * Named per offer (`freeItemStyle`, `freeDeliveryStyle`) rather than nested in a
 * group, matching how the rest of this global stays flat in the API and the
 * database.
 */
const bannerLookFields = (prefix: 'freeItem' | 'freeDelivery', enabledBy: string): Field => ({
  type: 'row',
  admin: { condition: (data) => Boolean(data?.[enabledBy]) },
  fields: [
    {
      name: `${prefix}Style`,
      type: 'select',
      defaultValue: prefix === 'freeItem' ? 'gradient' : 'strip',
      label: { en: 'Banner style', ar: 'شكل اللافتة' },
      options: optionsFrom(BANNER_STYLES, BANNER_STYLE_LABELS),
      admin: {
        description: {
          en: 'Give the two offers different shapes — two identical strips stacked above the header read as one long sentence. “Corner popup” is the odd one: instead of sitting on the page it slides into the corner a moment after it loads, and stays closed once the shopper closes it.',
          ar: 'امنح العرضين شكلين مختلفين — شريطان متطابقان فوق الترويسة يبدوان وكأنهما جملة واحدة طويلة. و«النافذة المنبثقة في الزاوية» تختلف عن البقية: فبدل أن تستقر في الصفحة تنزلق إلى الزاوية بعد لحظة من فتحها، وتبقى مغلقة بعد أن يغلقها المتسوّق.',
        },
      },
    },
    {
      name: `${prefix}Accent`,
      type: 'select',
      defaultValue: prefix === 'freeItem' ? 'violet' : 'emerald',
      label: { en: 'Colour', ar: 'اللون' },
      options: optionsFrom(BANNER_ACCENTS, BANNER_ACCENT_LABELS),
      admin: {
        description: {
          en: 'One choice drives the whole banner — background, edge and text — in both light and dark mode.',
          ar: 'اختيار واحد يحكم اللافتة كلها — الخلفية والحافة والنص — في الوضعين الفاتح والداكن.',
        },
      },
    },
    {
      name: `${prefix}Placement`,
      type: 'select',
      defaultValue: 'everywhere',
      label: { en: 'Where to show it', ar: 'أين تظهر' },
      options: optionsFrom(BANNER_PLACEMENTS, BANNER_PLACEMENT_LABELS),
      admin: {
        description: {
          en: 'Either way the offer still applies to every order — this only decides where it is advertised.',
          ar: 'في الحالتين يظل العرض ساريًا على كل الطلبات — هذا الخيار يحدد مكان الإعلان عنه فقط.',
        },
      },
    },
  ],
})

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
          label: { en: 'Offers', ar: 'العروض' },
          description: {
            en: 'These two are not just copy. Whatever is switched on here is applied to every bag and charged through Stripe, so the banner and the total a shopper pays are always the same promise.',
            ar: 'هذان العرضان ليسا مجرد نص. ما يُفعَّل هنا يُطبَّق على كل حقيبة ويُحتسب عبر Stripe، فتبقى اللافتة والمبلغ الذي يدفعه العميل وعدًا واحدًا.',
          },
          fields: [
            {
              type: 'collapsible',
              label: {
                en: 'Buy several, get one free',
                ar: 'اشترِ عدة قطع واحصل على واحدة مجانًا',
              },
              fields: [
                {
                  name: 'freeItemEnabled',
                  type: 'checkbox',
                  // Off by default: this one gives stock away, so it should be a
                  // decision somebody made rather than something a fresh install
                  // starts doing on its own.
                  defaultValue: false,
                  label: { en: 'Run this offer', ar: 'تشغيل هذا العرض' },
                  admin: {
                    description: {
                      en: 'The cheapest items in every qualifying group come off the total automatically — in the bag, at checkout, and on the receipt.',
                      ar: 'تُخصم أرخص القطع في كل مجموعة مؤهَّلة من الإجمالي تلقائيًا — في الحقيبة وعند الدفع وفي الفاتورة.',
                    },
                  },
                },
                {
                  type: 'row',
                  admin: { condition: (data) => Boolean(data?.freeItemEnabled) },
                  fields: [
                    {
                      name: 'freeItemBuyQuantity',
                      type: 'number',
                      min: 1,
                      max: 50,
                      defaultValue: OFFER_DEFAULTS.freeItemBuyQuantity,
                      label: { en: 'Items they pay for', ar: 'عدد القطع المدفوعة' },
                      admin: {
                        step: 1,
                        description: {
                          en: 'Set 4 for “buy 4, get the 5th free”.',
                          ar: 'اكتب 4 لتحصل على «اشترِ 4 والخامسة مجانًا».',
                        },
                      },
                    },
                    {
                      name: 'freeItemFreeQuantity',
                      type: 'number',
                      min: 1,
                      max: 10,
                      defaultValue: OFFER_DEFAULTS.freeItemFreeQuantity,
                      label: { en: 'Items they get free', ar: 'عدد القطع المجانية' },
                      admin: {
                        step: 1,
                        description: {
                          en: 'Usually 1. Counted per group, so a bag of ten earns the reward twice.',
                          ar: 'عادةً 1. تُحتسب لكل مجموعة، فحقيبة من عشر قطع تكسب المكافأة مرتين.',
                        },
                      },
                    },
                  ],
                },
                {
                  name: 'freeItemText',
                  type: 'text',
                  localized: true,
                  label: { en: 'Banner wording', ar: 'نص اللافتة' },
                  admin: {
                    condition: (data) => Boolean(data?.freeItemEnabled),
                    placeholder: 'Buy {buy}, get {free} free',
                    description: {
                      en: 'Leave empty and the wording is written from the numbers above, so changing 4 to 3 rewrites the banner by itself. Type your own to override it — {buy}, {free} and {total} are filled in for you.',
                      ar: 'اتركه فارغًا فيُكتب النص من الأرقام أعلاه، وبذلك يتغيّر النص وحده عند تبديل 4 بـ 3. اكتب نصك الخاص لتجاوزه — تُملأ {buy} و{free} و{total} تلقائيًا.',
                    },
                  },
                },
                bannerLookFields('freeItem', 'freeItemEnabled'),
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Free delivery over an amount', ar: 'شحن مجاني فوق مبلغ معيّن' },
              fields: [
                {
                  name: 'freeDeliveryEnabled',
                  type: 'checkbox',
                  // On by default, because the storefront promised exactly this
                  // in its own copy long before the figure was editable.
                  defaultValue: true,
                  label: { en: 'Run this offer', ar: 'تشغيل هذا العرض' },
                  admin: {
                    description: {
                      en: 'Switch off and every order pays the delivery charge below, whatever it is worth.',
                      ar: 'أوقِفه فيدفع كل طلب رسوم الشحن أدناه مهما بلغت قيمته.',
                    },
                  },
                },
                {
                  name: 'freeDeliveryThreshold',
                  type: 'number',
                  min: 0,
                  defaultValue: OFFER_DEFAULTS.freeDeliveryThreshold,
                  label: { en: 'Order value that earns it', ar: 'قيمة الطلب المؤهِّلة' },
                  admin: {
                    condition: (data) => Boolean(data?.freeDeliveryEnabled),
                    description: {
                      en: 'In US dollars, measured on the goods after any free items have come off — so the shop is never paying for the same item twice.',
                      ar: 'بالدولار الأمريكي، وتُقاس على البضاعة بعد خصم القطع المجانية — حتى لا يدفع المتجر ثمن القطعة نفسها مرتين.',
                    },
                  },
                },
                {
                  name: 'freeDeliveryText',
                  type: 'text',
                  localized: true,
                  label: { en: 'Banner wording', ar: 'نص اللافتة' },
                  admin: {
                    condition: (data) => Boolean(data?.freeDeliveryEnabled),
                    placeholder: 'Free delivery on orders over {amount}',
                    description: {
                      en: 'Leave empty to have it written from the amount above, so raising the threshold cannot leave the old figure on the page. {amount} and {rate} are filled in, already formatted as prices.',
                      ar: 'اتركه فارغًا ليُكتب من المبلغ أعلاه، فلا يبقى الرقم القديم معروضًا عند رفع الحد. تُملأ {amount} و{rate} منسّقتين كأسعار.',
                    },
                  },
                },
                bannerLookFields('freeDelivery', 'freeDeliveryEnabled'),
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Delivery charge', ar: 'رسوم الشحن' },
              fields: [
                {
                  name: 'deliveryRate',
                  type: 'number',
                  min: 0,
                  defaultValue: OFFER_DEFAULTS.deliveryRate,
                  label: { en: 'Flat delivery charge', ar: 'رسوم الشحن الثابتة' },
                  admin: {
                    description: {
                      en: 'In US dollars, charged on any order that has not earned free delivery. A shop that never charges for delivery sets this to 0 rather than switching the offer on with a threshold of nothing — that would advertise a promise it is not making.',
                      ar: 'بالدولار الأمريكي، وتُحتسب على كل طلب لم يستحق الشحن المجاني. المتجر الذي لا يتقاضى رسوم شحن إطلاقًا يضع 0 هنا بدلًا من تفعيل العرض بحد صفر، لأن ذلك يعلن وعدًا غير مقصود.',
                    },
                  },
                },
              ],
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
