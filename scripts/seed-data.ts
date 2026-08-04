// Shared definitions for the sample-data seed + cleanup scripts.
// Everything the seed creates is identifiable so `seed:clean` can remove it:
// products/categories by these slugs, and media by the SEED_MEDIA_PREFIX filename.

export const SEED_MEDIA_PREFIX = 'seed-'

export type Swatch = { bg: string; fg: string }

// Placeholder image colors per clothing color (hex without the leading #).
export const SWATCHES: Record<string, Swatch> = {
  White: { bg: 'f5f5f4', fg: '171717' },
  Black: { bg: '171717', fg: 'ffffff' },
  Navy: { bg: '1e293b', fg: 'ffffff' },
  Sand: { bg: 'd6cbb8', fg: '3f3f46' },
  Grey: { bg: '9ca3af', fg: '171717' },
  Olive: { bg: '4d5320', fg: 'ffffff' },
  Charcoal: { bg: '374151', fg: 'ffffff' },
  Indigo: { bg: '3730a3', fg: 'ffffff' },
  Khaki: { bg: 'b3a06a', fg: '171717' },
}

// Localized copy. `slug`, `price`, `colors` and `sizes` are shared across
// languages; only the human-readable text has an `Ar` counterpart. The seed
// writes the English values on create, then updates the `ar` locale.
export type SeedCategory = { slug: string; title: string; titleAr: string }

export const CATEGORIES: SeedCategory[] = [
  { slug: 't-shirts', title: 'T-Shirts', titleAr: 'تي شيرتات' },
  { slug: 'hoodies', title: 'Hoodies', titleAr: 'هوديز' },
  { slug: 'jackets', title: 'Jackets', titleAr: 'جاكيتات' },
  { slug: 'trousers', title: 'Trousers', titleAr: 'بناطيل' },
]

export type Size = 'xs' | 's' | 'm' | 'l' | 'xl' | 'xxl'

export type SeedProduct = {
  slug: string
  title: string
  titleAr: string
  price: number
  description: string
  descriptionAr: string
  categorySlug: string
  colors: string[] // canonical English names — see Products.ts
  sizes: Size[]
}

export const PRODUCTS: SeedProduct[] = [
  {
    slug: 'classic-cotton-tee',
    title: 'Classic Cotton Tee',
    titleAr: 'تي شيرت قطني كلاسيكي',
    price: 28,
    description:
      "A midweight 100% combed-cotton tee with a clean crew neck and a relaxed-but-not-baggy fit. The everyday staple you'll reach for first.",
    descriptionAr:
      'تي شيرت من القطن الممشط 100% بوزن متوسط، برقبة دائرية أنيقة وقَصّة مريحة دون أن تكون فضفاضة. القطعة الأساسية التي ستمتد يدك إليها أولًا كل يوم.',
    categorySlug: 't-shirts',
    colors: ['White', 'Navy', 'Black'],
    sizes: ['s', 'm', 'l', 'xl'],
  },
  {
    slug: 'oversized-graphic-tee',
    title: 'Oversized Graphic Tee',
    titleAr: 'تي شيرت واسع بطبعة',
    price: 34,
    description:
      'Dropped shoulders and a boxy, oversized cut in heavyweight cotton. Pre-washed for a soft hand and minimal shrinkage.',
    descriptionAr:
      'أكتاف منسدلة وقَصّة واسعة بتصميم صندوقي من قطن ثقيل الوزن. مغسول مسبقًا ليمنحك ملمسًا ناعمًا وأقل انكماش ممكن.',
    categorySlug: 't-shirts',
    colors: ['Black', 'Sand'],
    sizes: ['s', 'm', 'l', 'xl'],
  },
  {
    slug: 'everyday-pullover-hoodie',
    title: 'Everyday Pullover Hoodie',
    titleAr: 'هودي يومي سادة',
    price: 58,
    description:
      'Brushed-back fleece with a double-layer hood and ribbed cuffs. Warm, structured, and built to last wash after wash.',
    descriptionAr:
      'صوف مُمشّط من الداخل مع قلنسوة مزدوجة الطبقة وأساور مضلعة. دافئ ومتماسك ومصنوع ليدوم غسلة بعد أخرى.',
    categorySlug: 'hoodies',
    colors: ['Grey', 'Olive', 'Black'],
    sizes: ['s', 'm', 'l', 'xl'],
  },
  {
    slug: 'zip-up-fleece-hoodie',
    title: 'Zip-Up Fleece Hoodie',
    titleAr: 'هودي صوف بسحاب',
    price: 64,
    description:
      'A full-zip fleece with a smooth zipper and split kangaroo pockets. Layers easily under a jacket or on its own.',
    descriptionAr:
      'جاكيت صوف بسحاب كامل ناعم الحركة وجيوب كنغر مقسّمة. سهل التنسيق تحت جاكيت أو بمفرده.',
    categorySlug: 'hoodies',
    colors: ['Charcoal', 'Navy'],
    sizes: ['m', 'l', 'xl'],
  },
  {
    slug: 'denim-trucker-jacket',
    title: 'Denim Trucker Jacket',
    titleAr: 'جاكيت دنيم كلاسيكي',
    price: 98,
    description:
      'A rigid 12oz denim trucker with a timeless cut, antique-finish buttons, and an adjustable button-tab waist. Wears in beautifully.',
    descriptionAr:
      'جاكيت دنيم صلب بوزن 12 أونصة بقَصّة خالدة، وأزرار بلمسة عتيقة، وحزام خصر قابل للتعديل. يزداد جمالًا مع الاستخدام.',
    categorySlug: 'jackets',
    colors: ['Indigo', 'Black'],
    sizes: ['s', 'm', 'l', 'xl'],
  },
  {
    slug: 'slim-chino-trousers',
    title: 'Slim Chino Trousers',
    titleAr: 'بنطلون تشينو ضيق',
    price: 62,
    description:
      'Stretch-cotton chinos with a slim (not skinny) leg and a clean, tailored finish. Smart enough for the office, easy enough for the weekend.',
    descriptionAr:
      'بنطلون تشينو من قطن مطاطي بساق ضيقة (وليست ملتصقة) وتشطيب أنيق ومفصّل. راقٍ بما يكفي للعمل ومريح بما يكفي لعطلة نهاية الأسبوع.',
    categorySlug: 'trousers',
    colors: ['Khaki', 'Navy', 'Olive'],
    sizes: ['s', 'm', 'l', 'xl', 'xxl'],
  },
]
