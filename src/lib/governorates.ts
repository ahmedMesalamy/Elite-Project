/**
 * Egypt's 27 governorates, and what delivery to each one starts out costing.
 *
 * This is seed data, not the live answer. The rows it creates in the
 * `governorates` collection are what the storefront actually prices against,
 * and every one of them is editable in the admin panel — the fees below are a
 * starting point so a fresh install has a working checkout on the first order
 * rather than 27 blanks that all quote zero.
 *
 * Kept free of server imports so the seed script, the collection's field
 * defaults and the storefront can all read it.
 */

/** One governorate as the seed knows it, before an editor touches the fees. */
export type GovernorateSeed = {
  /**
   * A stable identifier that survives renaming.
   *
   * The name is localized and therefore editable in two languages; this is
   * what a re-run of the seed matches on, so correcting "Assiut" to "Asyut"
   * in the panel doesn't produce a second row on the next run.
   */
  code: string
  name: string
  nameAr: string
  /** In the store's currency — the same one product prices are set in. */
  deliveryFee: number
  /** Lower sorts first. Greater Cairo leads; the rest follow by region. */
  sortOrder: number
}

/**
 * The fee bands the defaults below are drawn from.
 *
 * Egypt's delivery pricing is geography, not alphabet: the three Greater Cairo
 * governorates are one metro area and cost the least to reach, the Delta and
 * Alexandria are a short run up the road, the Canal cities and the Nile valley
 * are a day out, and the frontier governorates — Sinai, the Red Sea coast, the
 * oases, Matrouh — are the ones couriers surcharge. Naming the bands here means
 * an editor raising prices can move four numbers instead of twenty-seven.
 */
const ZONE = {
  /** Cairo, Giza, Qalyubia — one continuous city. */
  greaterCairo: 5,
  /** Alexandria and the Delta. */
  delta: 7,
  /** The Canal cities and the Nile valley south of Cairo. */
  valley: 9,
  /** Sinai, the Red Sea, Matrouh and the New Valley. */
  frontier: 13,
} as const

export const EGYPT_GOVERNORATES: readonly GovernorateSeed[] = [
  // Greater Cairo first — it is where most orders go, and a shopper in Cairo
  // should not have to scroll past twenty entries to find it.
  { code: 'cairo', name: 'Cairo', nameAr: 'القاهرة', deliveryFee: ZONE.greaterCairo, sortOrder: 1 },
  { code: 'giza', name: 'Giza', nameAr: 'الجيزة', deliveryFee: ZONE.greaterCairo, sortOrder: 2 },
  {
    code: 'qalyubia',
    name: 'Qalyubia',
    nameAr: 'القليوبية',
    deliveryFee: ZONE.greaterCairo,
    sortOrder: 3,
  },

  // Alexandria and the Delta.
  {
    code: 'alexandria',
    name: 'Alexandria',
    nameAr: 'الإسكندرية',
    deliveryFee: ZONE.delta,
    sortOrder: 10,
  },
  { code: 'beheira', name: 'Beheira', nameAr: 'البحيرة', deliveryFee: ZONE.delta, sortOrder: 11 },
  {
    code: 'dakahlia',
    name: 'Dakahlia',
    nameAr: 'الدقهلية',
    deliveryFee: ZONE.delta,
    sortOrder: 12,
  },
  { code: 'damietta', name: 'Damietta', nameAr: 'دمياط', deliveryFee: ZONE.delta, sortOrder: 13 },
  { code: 'gharbia', name: 'Gharbia', nameAr: 'الغربية', deliveryFee: ZONE.delta, sortOrder: 14 },
  {
    code: 'kafr-el-sheikh',
    name: 'Kafr El Sheikh',
    nameAr: 'كفر الشيخ',
    deliveryFee: ZONE.delta,
    sortOrder: 15,
  },
  { code: 'monufia', name: 'Monufia', nameAr: 'المنوفية', deliveryFee: ZONE.delta, sortOrder: 16 },
  { code: 'sharqia', name: 'Sharqia', nameAr: 'الشرقية', deliveryFee: ZONE.delta, sortOrder: 17 },

  // The Canal cities.
  {
    code: 'ismailia',
    name: 'Ismailia',
    nameAr: 'الإسماعيلية',
    deliveryFee: ZONE.valley,
    sortOrder: 20,
  },
  {
    code: 'port-said',
    name: 'Port Said',
    nameAr: 'بورسعيد',
    deliveryFee: ZONE.valley,
    sortOrder: 21,
  },
  { code: 'suez', name: 'Suez', nameAr: 'السويس', deliveryFee: ZONE.valley, sortOrder: 22 },

  // The Nile valley, north to south.
  { code: 'fayoum', name: 'Fayoum', nameAr: 'الفيوم', deliveryFee: ZONE.valley, sortOrder: 30 },
  {
    code: 'beni-suef',
    name: 'Beni Suef',
    nameAr: 'بني سويف',
    deliveryFee: ZONE.valley,
    sortOrder: 31,
  },
  { code: 'minya', name: 'Minya', nameAr: 'المنيا', deliveryFee: ZONE.valley, sortOrder: 32 },
  { code: 'assiut', name: 'Assiut', nameAr: 'أسيوط', deliveryFee: ZONE.valley, sortOrder: 33 },
  { code: 'sohag', name: 'Sohag', nameAr: 'سوهاج', deliveryFee: ZONE.valley, sortOrder: 34 },
  { code: 'qena', name: 'Qena', nameAr: 'قنا', deliveryFee: ZONE.valley, sortOrder: 35 },
  { code: 'luxor', name: 'Luxor', nameAr: 'الأقصر', deliveryFee: ZONE.valley, sortOrder: 36 },
  { code: 'aswan', name: 'Aswan', nameAr: 'أسوان', deliveryFee: ZONE.frontier, sortOrder: 37 },

  // The frontier governorates.
  {
    code: 'red-sea',
    name: 'Red Sea',
    nameAr: 'البحر الأحمر',
    deliveryFee: ZONE.frontier,
    sortOrder: 40,
  },
  {
    code: 'new-valley',
    name: 'New Valley',
    nameAr: 'الوادي الجديد',
    deliveryFee: ZONE.frontier,
    sortOrder: 41,
  },
  { code: 'matrouh', name: 'Matrouh', nameAr: 'مطروح', deliveryFee: ZONE.frontier, sortOrder: 42 },
  {
    code: 'north-sinai',
    name: 'North Sinai',
    nameAr: 'شمال سيناء',
    deliveryFee: ZONE.frontier,
    sortOrder: 43,
  },
  {
    code: 'south-sinai',
    name: 'South Sinai',
    nameAr: 'جنوب سيناء',
    deliveryFee: ZONE.frontier,
    sortOrder: 44,
  },
]

/**
 * A governorate as the storefront needs it: one language, fee resolved.
 *
 * The checkout dropdown and the order-placing route both work in these rather
 * than in raw Payload documents, so neither has to care that the name is a
 * localized field or that the row carries editor-only columns.
 */
export type DeliveryZone = {
  id: number
  code: string
  name: string
  /** What delivery here costs, before any free-delivery offer is applied. */
  deliveryFee: number
  /** Free text an editor wrote, e.g. "2–3 working days". Null when blank. */
  estimate: string | null
}
