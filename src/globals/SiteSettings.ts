import type { DefaultValue, Field, GlobalConfig } from 'payload'

import { type Dictionary, getDictionary, toLocale } from '@/i18n'
import { CACHE_TAGS, revalidateTags } from '@/lib/cache'
import {
  BRAND_ACCENTS,
  BUTTON_STYLES,
  CARD_HOVERS,
  CONTENT_WIDTHS,
  CORNER_STYLES,
  FOOTER_STYLES,
  HEADER_LAYOUTS,
  HEADING_FONTS,
  HERO_SIZES,
  IMAGE_FITS,
  IMAGE_SHAPES,
  LAYOUT_DEFAULTS,
  PRODUCT_CARDS,
  PRODUCT_GRIDS,
  SALE_BADGES,
  type BrandAccent,
  type ButtonStyle,
  type CardHover,
  type ContentWidth,
  type CornerStyle,
  type FooterStyle,
  type HeaderLayout,
  type HeadingFont,
  type HeroSize,
  type ImageFit,
  type ImageShape,
  type ProductCardStyle,
  type ProductGrid,
  type SaleBadge,
} from '@/lib/layout'
import {
  ANNOUNCEMENT_DEFAULTS,
  ANNOUNCEMENT_STYLES,
  type AnnouncementStyle,
  BANNER_ACCENTS,
  BANNER_DEFAULTS,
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

const HEADER_LAYOUT_LABELS: Record<HeaderLayout, Label> = {
  inline: { en: 'Logo left, search in the middle', ar: 'الشعار يمينًا والبحث في المنتصف' },
  centered: { en: 'Logo centred, everything beneath', ar: 'الشعار في المنتصف وما تحته' },
  stacked: { en: 'Logo left, search on its own row', ar: 'الشعار جانبًا والبحث في سطر مستقل' },
}

const HEADING_FONT_LABELS: Record<HeadingFont, Label> = {
  fraunces: { en: 'Fraunces — refined serif', ar: 'فرونسيس — رقيق بحروف مذيّلة' },
  playfair: { en: 'Playfair — editorial serif', ar: 'بلاي فير — تحريري بحروف مذيّلة' },
  grotesk: { en: 'Space Grotesk — modern sans', ar: 'سبيس غروتيسك — عصري بلا تذييل' },
  inter: { en: 'Inter — same as body text', ar: 'إنتر — نفس خط النص' },
}

const BRAND_ACCENT_LABELS: Record<BrandAccent, Label> = {
  ink: { en: 'Ink — black and white', ar: 'حبري — أبيض وأسود' },
  emerald: { en: 'Emerald', ar: 'زمرّدي' },
  indigo: { en: 'Indigo', ar: 'نيلي' },
  violet: { en: 'Violet', ar: 'بنفسجي' },
  rose: { en: 'Rose', ar: 'وردي' },
  amber: { en: 'Amber', ar: 'كهرماني' },
}

const BUTTON_STYLE_LABELS: Record<ButtonStyle, Label> = {
  solid: { en: 'Solid fill', ar: 'ممتلئ' },
  outline: { en: 'Outline', ar: 'محدَّد بإطار' },
  soft: { en: 'Soft tint', ar: 'تظليل خفيف' },
}

const SALE_BADGE_LABELS: Record<SaleBadge, Label> = {
  red: { en: 'Red', ar: 'أحمر' },
  accent: { en: 'The brand colour', ar: 'لون العلامة' },
  ink: { en: 'Black and white', ar: 'أبيض وأسود' },
}

const IMAGE_SHAPE_LABELS: Record<ImageShape, Label> = {
  portrait: { en: 'Portrait — 4:5', ar: 'طولي — 4:5' },
  square: { en: 'Square — 1:1', ar: 'مربّع — 1:1' },
  classic: { en: 'Classic — 3:4', ar: 'كلاسيكي — 3:4' },
  tall: { en: 'Tall — 2:3', ar: 'ممدود — 2:3' },
}

const CARD_HOVER_LABELS: Record<CardHover, Label> = {
  zoom: { en: 'Zoom the image', ar: 'تكبير الصورة' },
  lift: { en: 'Lift the card', ar: 'رفع البطاقة' },
  fade: { en: 'Fade the image', ar: 'تعتيم الصورة' },
  none: { en: 'Nothing', ar: 'بلا تأثير' },
}

const HERO_SIZE_LABELS: Record<HeroSize, Label> = {
  compact: { en: 'Compact', ar: 'مضغوط' },
  standard: { en: 'Standard', ar: 'قياسي' },
  tall: { en: 'Tall', ar: 'ممتد' },
}

const ANNOUNCEMENT_STYLE_LABELS: Record<AnnouncementStyle, Label> = {
  strip: { en: 'Slim bar', ar: 'شريط رفيع' },
  gradient: { en: 'Gradient band', ar: 'شريط متدرّج' },
  card: { en: 'Highlight card', ar: 'بطاقة بارزة' },
  ribbon: { en: 'Centred ribbon', ar: 'شارة في المنتصف' },
  ticker: { en: 'Scrolling ticker', ar: 'شريط متحرّك' },
}

const CONTENT_WIDTH_LABELS: Record<ContentWidth, Label> = {
  standard: { en: 'Standard', ar: 'قياسي' },
  wide: { en: 'Wide', ar: 'عريض' },
  narrow: { en: 'Narrow', ar: 'ضيّق' },
}

const CORNER_STYLE_LABELS: Record<CornerStyle, Label> = {
  soft: { en: 'Soft', ar: 'ناعمة' },
  sharp: { en: 'Square', ar: 'حادّة' },
  round: { en: 'Rounded', ar: 'دائرية' },
}

const FOOTER_STYLE_LABELS: Record<FooterStyle, Label> = {
  dark: { en: 'Dark band', ar: 'شريط داكن' },
  light: { en: 'Light, with a rule', ar: 'فاتح مع خط فاصل' },
  minimal: { en: 'Minimal, one centred line', ar: 'مختصر في سطر واحد' },
}

const PRODUCT_GRID_LABELS: Record<ProductGrid, Label> = {
  comfortable: { en: 'Comfortable — 2 / 3 / 4 across', ar: 'مريح — 2 / 3 / 4 في الصف' },
  compact: { en: 'Compact — 2 / 4 / 5 across', ar: 'مضغوط — 2 / 4 / 5 في الصف' },
  spacious: { en: 'Spacious — 1 / 2 / 3 across', ar: 'واسع — 1 / 2 / 3 في الصف' },
}

const PRODUCT_CARD_LABELS: Record<ProductCardStyle, Label> = {
  surface: { en: 'Card', ar: 'بطاقة' },
  plain: { en: 'No card', ar: 'بلا بطاقة' },
  outline: { en: 'Outline only', ar: 'إطار فقط' },
}

const IMAGE_FIT_LABELS: Record<ImageFit, Label> = {
  contain: { en: 'Fit the whole product in', ar: 'إظهار المنتج كاملًا' },
  cover: { en: 'Fill the frame, cropping', ar: 'ملء الإطار مع الاقتصاص' },
}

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
 * A "put this section back" button.
 *
 * Rendered as a `ui` field, which means it holds no value and adds no column —
 * it is a control, not a setting. The defaults for its own section travel to
 * the browser through `clientProps`, so the component knows how to restore a
 * group of fields without knowing which fields any group has.
 *
 * Every value it restores is read from the same constant the field's own
 * `defaultValue` reads from. That is what makes the button trustworthy: there
 * is no second definition of "default" for the two to drift apart on.
 */
const restoreDefaults = (
  name: string,
  label: Label,
  defaults: Record<string, boolean | number | string>,
): Field => ({
  name,
  type: 'ui',
  admin: {
    components: {
      Field: {
        path: '/components/admin/RestoreDefaults#RestoreDefaults',
        clientProps: { defaults, label },
      },
    },
  },
})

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
              type: 'row',
              admin: { condition: (data) => Boolean(data?.announcementEnabled) },
              fields: [
                {
                  name: 'announcementStyle',
                  type: 'select',
                  defaultValue: ANNOUNCEMENT_DEFAULTS.style,
                  label: { en: 'Bar style', ar: 'شكل الشريط' },
                  options: optionsFrom(ANNOUNCEMENT_STYLES, ANNOUNCEMENT_STYLE_LABELS),
                  admin: {
                    description: {
                      en: 'The same five the offer banners use, because the two sit stacked on one another — two adjacent bars built from different vocabularies is how the top of a site stops looking designed. The offers’ sixth style, the corner popup, is not offered here: a standing message that can be dismissed forever is not a standing message.',
                      ar: 'الأشكال الخمسة نفسها المستخدمة في لافتات العروض، لأن الاثنين يتجاوران — وشريطان متلاصقان بأسلوبين مختلفين يفقدان أعلى الموقع تناسقه. أما الشكل السادس للعروض، النافذة المنبثقة، فغير متاح هنا: الرسالة الدائمة التي يمكن إغلاقها نهائيًا ليست دائمة.',
                    },
                  },
                },
                {
                  name: 'announcementAccent',
                  type: 'select',
                  defaultValue: ANNOUNCEMENT_DEFAULTS.accent,
                  label: { en: 'Bar colour', ar: 'لون الشريط' },
                  options: optionsFrom(BANNER_ACCENTS, BANNER_ACCENT_LABELS),
                  admin: {
                    description: {
                      en: 'Ink is the near-black strip the shop has always used. It stays dark in both themes on purpose — against a near-black page it reads as one step of elevation, where inverting it would cut a white band across the top of the site.',
                      ar: 'اللون الحبري هو الشريط شبه الأسود الذي استخدمه المتجر دائمًا. ويبقى داكنًا في الوضعين عمدًا — فأمام صفحة شبه سوداء يبدو كدرجة ارتفاع واحدة، بينما عكسه يقطع شريطًا أبيض أعلى الموقع.',
                    },
                  },
                },
              ],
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
                  en: 'The strip above the header, in whichever style and colour you chose above.',
                  ar: 'الشريط أعلى الترويسة، بالشكل واللون اللذين اخترتهما أعلاه.',
                },
              },
            },
            // The look only. Restoring the wording would throw away a sentence
            // somebody wrote, which is a different kind of loss from a colour.
            restoreDefaults(
              'restoreAnnouncementLook',
              { en: 'the bar’s look', ar: 'شكل الشريط' },
              {
                announcementStyle: ANNOUNCEMENT_DEFAULTS.style,
                announcementAccent: ANNOUNCEMENT_DEFAULTS.accent,
              },
            ),
          ],
        },
        {
          label: { en: 'Layout', ar: 'التخطيط' },
          description: {
            en: 'How the shop is arranged. Every option starts on what the site has been showing, so nothing here changes until you change it — and any of it can be changed back in one click.',
            ar: 'طريقة ترتيب المتجر. يبدأ كل خيار على ما يعرضه الموقع أصلًا، فلا يتغيّر شيء حتى تغيّره أنت — ويمكن التراجع عن أي خيار بنقرة واحدة.',
          },
          fields: [
            {
              type: 'collapsible',
              label: { en: 'Type and colour', ar: 'الخط واللون' },
              fields: [
                {
                  name: 'headingFont',
                  type: 'select',
                  defaultValue: LAYOUT_DEFAULTS.headingFont,
                  label: { en: 'Heading font', ar: 'خط العناوين' },
                  options: optionsFrom(HEADING_FONTS, HEADING_FONT_LABELS),
                  admin: {
                    description: {
                      en: 'Body text stays Inter whichever you pick — it is setting prices and labels, and wants no personality at all. Each option carries a matched Arabic face, so the two languages keep one voice. A font you have not selected is never downloaded.',
                      ar: 'يبقى نص المحتوى بخط إنتر مهما اخترت — فهو يعرض الأسعار والبيانات ولا يحتاج طابعًا خاصًا. ولكل خيار خط عربي مقابل ليبقى للغتين صوت واحد. ولا يُحمَّل أي خط لم تختره.',
                    },
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'brandAccent',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.accent,
                      label: { en: 'Brand colour', ar: 'لون العلامة' },
                      options: optionsFrom(BRAND_ACCENTS, BRAND_ACCENT_LABELS),
                      admin: {
                        description: {
                          en: 'Every primary button, the selected filter, the bag count. One colour rather than three separate ones — a shop that can set them independently ends up with three that disagree.',
                          ar: 'يشمل كل زر رئيسي والمرشّح المحدَّد وعدّاد الحقيبة. لون واحد لا ثلاثة — فالمتجر الذي يضبطها منفصلة ينتهي بثلاثة ألوان غير متناسقة.',
                        },
                      },
                    },
                    {
                      name: 'buttonStyle',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.buttons,
                      label: { en: 'Button style', ar: 'شكل الأزرار' },
                      options: optionsFrom(BUTTON_STYLES, BUTTON_STYLE_LABELS),
                      admin: {
                        description: {
                          en: 'How the brand colour fills a button. Outline and soft are lighter in weight, for a palette where a solid fill is too heavy against the product photography.',
                          ar: 'كيف يملأ لون العلامة الزر. الإطار والتظليل الخفيف أقل ثقلًا، ويناسبان لوحة ألوان يبدو فيها الملء الكامل ثقيلًا بجانب صور المنتجات.',
                        },
                      },
                    },
                    {
                      name: 'saleBadgeColor',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.saleBadge,
                      label: { en: 'Sale badge', ar: 'شارة التخفيض' },
                      options: optionsFrom(SALE_BADGES, SALE_BADGE_LABELS),
                      admin: {
                        description: {
                          en: 'The “Save 40%” tag on a discounted product. Red reads as urgent, which is usually right — and usually wrong next to a palette that is not neutral.',
                          ar: 'شارة «وفّر 40%» على المنتج المخفَّض. الأحمر يوحي بالإلحاح وهو صواب غالبًا — وخطأ غالبًا بجانب لوحة ألوان غير محايدة.',
                        },
                      },
                    },
                  ],
                },
                restoreDefaults(
                  'restoreTypeAndColour',
                  { en: 'type and colour', ar: 'الخط واللون' },
                  {
                    headingFont: LAYOUT_DEFAULTS.headingFont,
                    brandAccent: LAYOUT_DEFAULTS.accent,
                    buttonStyle: LAYOUT_DEFAULTS.buttons,
                    saleBadgeColor: LAYOUT_DEFAULTS.saleBadge,
                  },
                ),
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Page frame', ar: 'إطار الصفحة' },
              fields: [
                {
                  name: 'headerLayout',
                  type: 'select',
                  defaultValue: LAYOUT_DEFAULTS.header,
                  label: { en: 'Header arrangement', ar: 'ترتيب الترويسة' },
                  options: optionsFrom(HEADER_LAYOUTS, HEADER_LAYOUT_LABELS),
                  admin: {
                    description: {
                      en: 'On a phone all three look the same: the bag stays out in the open, the rest folds into the menu, and search keeps its own row. That is not a style choice — the full row does not fit a phone in either language.',
                      ar: 'تتشابه الخيارات الثلاثة على الهاتف: تبقى الحقيبة ظاهرة، وتنطوي البقية في القائمة، ويحتفظ البحث بسطره. وهذا ليس خيارًا جماليًا — فالصف الكامل لا يتّسع في الهاتف بأي من اللغتين.',
                    },
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'contentWidth',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.contentWidth,
                      label: { en: 'Content width', ar: 'عرض المحتوى' },
                      options: optionsFrom(CONTENT_WIDTHS, CONTENT_WIDTH_LABELS),
                      admin: {
                        description: {
                          en: 'How far the page runs on a wide screen. Moves the header, the footer, the banners and the page body together — they have to agree or the site looks misaligned.',
                          ar: 'إلى أي مدى تمتد الصفحة على الشاشات العريضة. يحرّك الترويسة والتذييل واللافتات والمحتوى معًا، فلا بد أن تتفق وإلا بدا الموقع غير متناسق.',
                        },
                      },
                    },
                    {
                      name: 'cornerStyle',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.corners,
                      label: { en: 'Corners', ar: 'الزوايا' },
                      options: optionsFrom(CORNER_STYLES, CORNER_STYLE_LABELS),
                      admin: {
                        description: {
                          en: 'Every card, button and field at once. One setting rather than two, because a shop with rounded buttons and square cards does not read as a style — it reads as a mistake.',
                          ar: 'يشمل كل بطاقة وزر وحقل دفعة واحدة. إعداد واحد لا اثنان، لأن متجرًا بأزرار دائرية وبطاقات حادّة لا يبدو أسلوبًا بل خطأً.',
                        },
                      },
                    },
                  ],
                },
                {
                  name: 'heroSize',
                  type: 'select',
                  defaultValue: LAYOUT_DEFAULTS.heroSize,
                  label: { en: 'Hero size', ar: 'حجم الواجهة' },
                  options: optionsFrom(HERO_SIZES, HERO_SIZE_LABELS),
                  admin: {
                    description: {
                      en: 'How much of the first screen the home page hero takes. Only does anything once a hero image is uploaded — without one the hero is three lines of copy and is as tall as the copy needs.',
                      ar: 'مقدار ما تشغله واجهة الصفحة الرئيسية من الشاشة الأولى. لا أثر له قبل رفع صورة للواجهة — فبدونها تتكوّن الواجهة من ثلاثة أسطر نصية بارتفاع النص نفسه.',
                    },
                  },
                },
                {
                  name: 'footerStyle',
                  type: 'select',
                  defaultValue: LAYOUT_DEFAULTS.footer,
                  label: { en: 'Footer', ar: 'التذييل' },
                  options: optionsFrom(FOOTER_STYLES, FOOTER_STYLE_LABELS),
                  admin: {
                    description: {
                      en: 'The minimal option drops the tagline and the shop link rather than shrinking them — a short footer that still lists everything is just a cramped one.',
                      ar: 'يحذف الخيار المختصر الشعار النصي ورابط المتجر بدل تصغيرهما — فالتذييل القصير الذي يعرض كل شيء ليس مختصرًا بل مزدحمًا.',
                    },
                  },
                },
                restoreDefaults(
                  'restorePageFrame',
                  { en: 'the page frame', ar: 'إطار الصفحة' },
                  {
                    headerLayout: LAYOUT_DEFAULTS.header,
                    contentWidth: LAYOUT_DEFAULTS.contentWidth,
                    cornerStyle: LAYOUT_DEFAULTS.corners,
                    heroSize: LAYOUT_DEFAULTS.heroSize,
                    footerStyle: LAYOUT_DEFAULTS.footer,
                  },
                ),
              ],
            },
            {
              type: 'collapsible',
              label: { en: 'Product grid', ar: 'شبكة المنتجات' },
              fields: [
                {
                  name: 'productGrid',
                  type: 'select',
                  defaultValue: LAYOUT_DEFAULTS.productGrid,
                  label: { en: 'Products across the page', ar: 'عدد المنتجات في الصف' },
                  options: optionsFrom(PRODUCT_GRIDS, PRODUCT_GRID_LABELS),
                  admin: {
                    description: {
                      en: 'The three counts are phone / tablet / desktop. Applies to the shop page, the saved items and the “you may also like” row alike. Compact suits a deep catalogue; spacious suits a short one, where each product can afford to be an image.',
                      ar: 'الأعداد الثلاثة للهاتف واللوحي والحاسوب. تنطبق على صفحة المتجر والعناصر المحفوظة وصف «قد يعجبك أيضًا». المضغوط يناسب الكتالوج الكبير، والواسع يناسب القصير حيث يمكن لكل منتج أن يكون صورة.',
                    },
                  },
                },
                {
                  type: 'row',
                  fields: [
                    {
                      name: 'productCardStyle',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.productCard,
                      label: { en: 'Card treatment', ar: 'شكل البطاقة' },
                      options: optionsFrom(PRODUCT_CARDS, PRODUCT_CARD_LABELS),
                      admin: {
                        description: {
                          en: 'A card gives a cut-out product something to sit on. Remove it and the images meet the page directly, which suits photography and leaves a cut-out floating.',
                          ar: 'تمنح البطاقة المنتجَ المفرَّغ أرضية يستقر عليها. وبإزالتها تلتقي الصور بالصفحة مباشرة، وهو ما يناسب التصوير الفوتوغرافي ويترك المنتج المفرَّغ معلّقًا.',
                        },
                      },
                    },
                    {
                      name: 'productImageShape',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.imageShape,
                      label: { en: 'Image shape', ar: 'شكل الصورة' },
                      options: optionsFrom(IMAGE_SHAPES, IMAGE_SHAPE_LABELS),
                      admin: {
                        description: {
                          en: 'A flat-lay suits the square; a full-length shot on a model suits the tall one. Same question as the fit below — it depends on how you shoot.',
                          ar: 'التصوير المسطّح يناسبه المربّع، واللقطة الكاملة على عارض يناسبها الممدود. وهو السؤال نفسه المطروح أدناه — يعتمد على طريقة تصويرك.',
                        },
                      },
                    },
                    {
                      name: 'productImageFit',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.imageFit,
                      label: { en: 'Product images', ar: 'صور المنتجات' },
                      options: optionsFrom(IMAGE_FITS, IMAGE_FIT_LABELS),
                      admin: {
                        description: {
                          en: 'The one setting here that can spoil good photography if it is wrong. Fitting shows a cut-out whole and letterboxes a photo; filling crops to the frame and takes the sleeves off a cut-out. Which is right depends on how you shoot.',
                          ar: 'هذا هو الإعداد الوحيد هنا الذي قد يُفسد صورًا جيدة إن كان خاطئًا. «الإظهار الكامل» يعرض المنتج المفرَّغ كاملًا ويترك هوامش حول الصورة، و«ملء الإطار» يقتصّ الصورة وقد يقطع أطراف المنتج المفرَّغ. والصواب يعتمد على طريقة تصويرك.',
                        },
                      },
                    },
                    {
                      name: 'productCardHover',
                      type: 'select',
                      defaultValue: LAYOUT_DEFAULTS.cardHover,
                      label: { en: 'On hover', ar: 'عند مرور المؤشر' },
                      options: optionsFrom(CARD_HOVERS, CARD_HOVER_LABELS),
                      admin: {
                        description: {
                          en: '“Nothing” is a real choice, not a cop-out: hover never fires on a phone, so a shop whose visitors are mostly on one is paying for an effect nobody sees.',
                          ar: '«بلا تأثير» خيار حقيقي لا تهرّب: لا يعمل مرور المؤشر على الهاتف، فالمتجر الذي يأتيه أغلب زواره من الهواتف يدفع ثمن تأثير لا يراه أحد.',
                        },
                      },
                    },
                  ],
                },
                restoreDefaults(
                  'restoreProductGrid',
                  { en: 'the product grid', ar: 'شبكة المنتجات' },
                  {
                    productGrid: LAYOUT_DEFAULTS.productGrid,
                    productCardStyle: LAYOUT_DEFAULTS.productCard,
                    productImageShape: LAYOUT_DEFAULTS.imageShape,
                    productImageFit: LAYOUT_DEFAULTS.imageFit,
                    productCardHover: LAYOUT_DEFAULTS.cardHover,
                  },
                ),
              ],
            },
          ],
        },
        {
          label: { en: 'Offers', ar: 'العروض' },
          description: {
            en: 'These two are not just copy. Whatever is switched on here is applied to every bag and to the total on every order, so the banner and the amount a shopper is asked for are always the same promise.',
            ar: 'هذان العرضان ليسا مجرد نص. ما يُفعَّل هنا يُطبَّق على كل حقيبة وعلى إجمالي كل طلب، فتبقى اللافتة والمبلغ المطلوب من العميل وعدًا واحدًا.',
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
                restoreDefaults(
                  'restoreFreeItemLook',
                  { en: 'this banner’s look', ar: 'شكل هذه اللافتة' },
                  {
                    freeItemStyle: BANNER_DEFAULTS.freeItem.style,
                    freeItemAccent: BANNER_DEFAULTS.freeItem.accent,
                    freeItemPlacement: 'everywhere',
                  },
                ),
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
                restoreDefaults(
                  'restoreFreeDeliveryLook',
                  { en: 'this banner’s look', ar: 'شكل هذه اللافتة' },
                  {
                    freeDeliveryStyle: BANNER_DEFAULTS.freeDelivery.style,
                    freeDeliveryAccent: BANNER_DEFAULTS.freeDelivery.accent,
                    freeDeliveryPlacement: 'everywhere',
                  },
                ),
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
                  label: { en: 'Fallback delivery charge', ar: 'رسوم الشحن الاحتياطية' },
                  admin: {
                    description: {
                      en: 'What an order is charged when no governorate has been chosen yet — the figure the bag page quotes before checkout, and the one used if a governorate row is ever missing. Once the shopper picks a governorate, that governorate’s own charge (Shop → Governorates) replaces this. A shop that never charges for delivery sets this to 0 rather than switching the offer on with a threshold of nothing — that would advertise a promise it is not making.',
                      ar: 'ما يُحتسب على الطلب قبل اختيار محافظة — وهو الرقم الذي تعرضه صفحة الحقيبة قبل إتمام الطلب، والمستخدم إذا غابت بيانات المحافظة. وبمجرد أن يختار المتسوّق محافظة، تحل رسوم تلك المحافظة (المتجر ← المحافظات) محل هذا الرقم. المتجر الذي لا يتقاضى رسوم شحن إطلاقًا يضع 0 هنا بدلًا من تفعيل العرض بحد صفر، لأن ذلك يعلن وعدًا غير مقصود.',
                    },
                  },
                },
              ],
            },
          ],
        },
        {
          label: { en: 'Orders', ar: 'الطلبات' },
          description: {
            en: 'Online payment is off, so an order is a request rather than a sale: the shop emails the shopper a copy and emails you the full order — name, phone, address and items — so you can call and confirm it. Set who receives that second email here.',
            ar: 'الدفع الإلكتروني متوقف، لذا يُعدّ الطلب طلبًا لا عملية بيع: يرسل المتجر نسخة للمتسوّق ويرسل إليك الطلب كاملًا — الاسم والهاتف والعنوان والقطع — لتتصل به وتؤكّده. حدّد هنا من يستقبل تلك الرسالة.',
          },
          fields: [
            {
              name: 'orderNotificationEmails',
              type: 'array',
              label: { en: 'Send new orders to', ar: 'إرسال الطلبات الجديدة إلى' },
              labels: {
                singular: { en: 'Recipient', ar: 'مستلم' },
                plural: { en: 'Recipients', ar: 'المستلمون' },
              },
              admin: {
                description: {
                  en: 'Every address here gets a copy of each new order. Leave the list empty and the shop falls back to the ORDER_NOTIFICATION_EMAIL environment variable, and then to the email address of the first admin account — so a new order is never sent nowhere.',
                  ar: 'يصل إلى كل عنوان هنا نسخة من كل طلب جديد. اترك القائمة فارغة فيرجع المتجر إلى متغيّر البيئة ORDER_NOTIFICATION_EMAIL، ثم إلى بريد أول حساب مسؤول — حتى لا يضيع أي طلب جديد دون مُستلِم.',
                },
              },
              fields: [
                {
                  name: 'address',
                  type: 'email',
                  required: true,
                  label: { en: 'Email address', ar: 'البريد الإلكتروني' },
                },
              ],
            },
            {
              name: 'orderNotificationLocale',
              type: 'select',
              defaultValue: 'en',
              label: { en: 'Language of your copy', ar: 'لغة نسختك' },
              options: [
                { label: 'English', value: 'en' },
                { label: 'العربية', value: 'ar' },
              ],
              admin: {
                description: {
                  en: 'Only affects the email that comes to you. The shopper’s copy is always written in the language they were shopping in.',
                  ar: 'يؤثر فقط على الرسالة التي تصلك أنت. أما نسخة المتسوّق فتُكتب دائمًا باللغة التي كان يتسوّق بها.',
                },
              },
            },
          ],
        },
        {
          label: { en: 'Contact', ar: 'اتصل بنا' },
          description: {
            en: 'The Contact page at /contact, and what a message sent from it does. Everything here is optional — leave the page switched off and the storefront has no contact page and no link to one.',
            ar: 'صفحة «اتصل بنا» على /contact، وما يحدث عند إرسال رسالة منها. كل ما هنا اختياري — أوقف الصفحة فلا يكون في المتجر صفحة اتصال ولا رابط إليها.',
          },
          fields: [
            {
              name: 'contactEnabled',
              type: 'checkbox',
              defaultValue: true,
              label: { en: 'Show the contact page', ar: 'إظهار صفحة الاتصال' },
              admin: {
                description: {
                  en: 'Puts the page up and links to it from the footer. Unticked, the page returns Not Found and the link disappears — messages already received are kept either way.',
                  ar: 'ينشر الصفحة ويضع رابطًا إليها في التذييل. وعند إلغاء التحديد تعرض الصفحة «غير موجودة» ويختفي الرابط — وتبقى الرسائل التي وصلت في الحالتين.',
                },
              },
            },
            {
              name: 'contactEmail',
              type: 'email',
              label: { en: 'Send messages to', ar: 'إرسال الرسائل إلى' },
              admin: {
                condition: (data) => Boolean(data?.contactEnabled),
                description: {
                  en: 'Where a message from the contact form is emailed. Leave it empty and it goes to exactly the same place a new order does — the addresses under the Orders tab — which is usually what you want and is one address to keep up to date instead of two.',
                  ar: 'العنوان الذي تُرسل إليه رسائل نموذج الاتصال. اتركه فارغًا فتذهب إلى المكان نفسه الذي يذهب إليه أي طلب جديد — العناوين في تبويب «الطلبات» — وهو الخيار المناسب غالبًا، فتحتفظ بعنوان واحد بدل اثنين.',
                },
              },
            },
            {
              name: 'contactPhone',
              type: 'text',
              label: { en: 'Phone number', ar: 'رقم الهاتف' },
              admin: {
                condition: (data) => Boolean(data?.contactEnabled),
                description: {
                  en: 'Shown on the contact page as a number a shopper can tap to call. Write it the way you would say it — “+20 100 123 4567”. Leave it empty and the page shows the form alone.',
                  ar: 'يظهر في صفحة الاتصال كرقم يمكن للمتسوّق الضغط عليه للاتصال. اكتبه كما تنطقه — «+20 100 123 4567». اتركه فارغًا فتعرض الصفحة النموذج وحده.',
                },
              },
            },
            {
              name: 'contactWhatsApp',
              type: 'text',
              label: { en: 'WhatsApp number', ar: 'رقم واتساب' },
              admin: {
                condition: (data) => Boolean(data?.contactEnabled),
                description: {
                  en: 'Optional, and separate from the phone number above because it opens a chat rather than a call — plenty of shops want one and not the other. Digits and a country code, e.g. “+20 100 123 4567”.',
                  ar: 'اختياري، وهو منفصل عن رقم الهاتف أعلاه لأنه يفتح محادثة لا مكالمة — وكثير من المتاجر يريد أحدهما دون الآخر. أرقام مع رمز الدولة، مثل «+20 100 123 4567».',
                },
              },
            },
            {
              name: 'contactHeading',
              type: 'text',
              localized: true,
              label: { en: 'Page heading', ar: 'عنوان الصفحة' },
              defaultValue: fromDictionary((dict) => dict.contact.heading),
              admin: {
                condition: (data) => Boolean(data?.contactEnabled),
              },
            },
            {
              name: 'contactIntro',
              type: 'textarea',
              localized: true,
              label: { en: 'Intro', ar: 'نص تمهيدي' },
              defaultValue: fromDictionary((dict) => dict.contact.intro),
              admin: {
                condition: (data) => Boolean(data?.contactEnabled),
                description: {
                  en: 'A line or two above the form. Say when you answer, if that is useful — “We reply within one working day”.',
                  ar: 'سطر أو سطران فوق النموذج. اذكر موعد ردّك إن كان ذلك مفيدًا — «نرد خلال يوم عمل واحد».',
                },
              },
            },
          ],
        },
        {
          label: { en: 'Home page', ar: 'الصفحة الرئيسية' },
          fields: [
            {
              type: 'collapsible',
              label: { en: 'Featured collection', ar: 'المجموعة المميّزة' },
              admin: {
                description: {
                  en: 'Puts one collection’s products at the top of the home page, above the catalogue — “Best sellers”, “New in”. Create the collections themselves under Shop → Collections.',
                  ar: 'يضع منتجات مجموعة واحدة في أعلى الصفحة الرئيسية فوق الكتالوج — «الأكثر مبيعًا»، «وصل حديثًا». أنشئ المجموعات نفسها من المتجر ← المجموعات.',
                },
              },
              fields: [
                {
                  name: 'featuredCollection',
                  type: 'relationship',
                  relationTo: 'collections',
                  label: { en: 'Collection to feature', ar: 'المجموعة المراد إبرازها' },
                  admin: {
                    description: {
                      en: 'Leave empty and the home page opens straight onto the catalogue, exactly as it did before. The products keep the order you dragged them into on the collection itself.',
                      ar: 'اتركه فارغًا فتبدأ الصفحة الرئيسية بالكتالوج مباشرة كما كانت من قبل. وتحتفظ المنتجات بالترتيب الذي رتّبتها به داخل المجموعة.',
                    },
                  },
                },
                {
                  name: 'featuredCollectionLimit',
                  type: 'number',
                  min: 1,
                  max: 24,
                  defaultValue: 8,
                  label: { en: 'How many to show', ar: 'عدد المنتجات المعروضة' },
                  admin: {
                    step: 1,
                    condition: (data) => Boolean(data?.featuredCollection),
                    description: {
                      en: 'The first few, in the collection’s own order. The rest are one tap away on the collection’s page — a home page that shows sixty products has no top.',
                      ar: 'أول عدد منها بترتيب المجموعة نفسه. والباقي على بُعد ضغطة في صفحة المجموعة — فالصفحة الرئيسية التي تعرض ستين منتجًا بلا صدر.',
                    },
                  },
                },
              ],
            },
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
