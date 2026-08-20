import type { Dictionary } from './en'

/**
 * Arabic has six plural categories (zero/one/two/few/many/other), not the two
 * English gets away with. This picks the right noun form for a count.
 *
 *   1 -> عنصر واحد   2 -> عنصران   3–10 -> 5 عناصر   11–99 -> 15 عنصرًا
 */
function plural(
  count: number,
  forms: { zero: string; one: string; two: string; few: string; many: string; other: string },
): string {
  const mod100 = count % 100
  if (count === 0) return forms.zero
  if (count === 1) return forms.one
  if (count === 2) return forms.two
  if (mod100 >= 3 && mod100 <= 10) return `${count} ${forms.few}`
  if (mod100 >= 11 && mod100 <= 99) return `${count} ${forms.many}`
  return `${count} ${forms.other}`
}

const items = (count: number) =>
  plural(count, {
    zero: 'لا عناصر',
    one: 'عنصر واحد',
    two: 'عنصران',
    few: 'عناصر',
    many: 'عنصرًا',
    other: 'عنصر',
  })

/** Clothing counted as pieces — what the offers talk about, item by item. */
const pieces = (count: number) =>
  plural(count, {
    zero: 'لا قطع',
    one: 'قطعة واحدة',
    two: 'قطعتان',
    few: 'قطع',
    many: 'قطعة',
    other: 'قطعة',
  })

// `satisfies Dictionary` keeps this file honest: if a key is added to en.ts and
// not here, TypeScript fails the build rather than silently falling back.
export const ar = {
  meta: {
    title: 'متجر إيليت',
    description: 'أساسيات عصرية لخزانة ملابسك، صُنعت بعناية لتدوم.',
    notFound: 'غير موجود',
  },
  common: {
    brand: 'إيليت',
    continueShopping: 'متابعة التسوق',
    noImage: 'لا توجد صورة',
    loading: 'جارٍ التحميل…',
  },
  announcement: 'أساسيات الموسم الجديد · إرجاع سهل خلال 30 يومًا',
  nav: {
    shop: 'المتجر',
    account: 'حسابي',
    signIn: 'تسجيل الدخول',
    bag: 'الحقيبة',
    bagCount: (count: number) => `الحقيبة (${items(count)})`,
    language: 'اللغة',
    switchTo: (language: string) => `التبديل إلى ${language}`,
    languages: { en: 'الإنجليزية', ar: 'العربية' },
    menu: 'القائمة',
    openMenu: 'فتح القائمة',
    closeMenu: 'إغلاق القائمة',
  },
  theme: {
    label: 'تغيير المظهر',
    system: 'حسب النظام',
    light: 'فاتح',
    dark: 'داكن',
    announce: (mode: string) => `المظهر: ${mode}`,
  },
  wishlist: {
    nav: 'المحفوظات',
    navCount: (count: number) => `المحفوظات (${items(count)})`,
    heading: 'العناصر المحفوظة',
    meta: 'العناصر المحفوظة — متجر إيليت',
    emptyHeading: 'لم تحفظ أي شيء بعد',
    emptyBody: 'اضغط على القلب في أي منتج ليبقى هنا لوقت لاحق.',
    add: 'احفظ لوقت لاحق',
    remove: 'إزالة من المحفوظات',
    loading: 'جارٍ تحميل العناصر المحفوظة…',
  },
  home: {
    eyebrow: 'موسم جديد',
    heading: 'أساسيات خزانتك، صُنعت لتدوم.',
    subheading: 'قطع أساسية مدروسة من أفخر الأقمشة — صُممت لترتديها وتغسلها وترتديها من جديد.',
    allProducts: 'كل المنتجات',
    resultsFor: (query: string) => `نتائج البحث عن «${query}»`,
    itemCount: items,
    emptySearch: 'لا توجد منتجات تطابق بحثك.',
    emptyFilters: 'لا توجد منتجات تطابق عوامل التصفية هذه.',
  },
  search: {
    placeholder: 'ابحث عن المنتجات…',
    label: 'ابحث عن المنتجات',
    submit: 'بحث',
  },
  sort: {
    label: 'الترتيب',
    newest: 'الأحدث',
    priceAsc: 'السعر: من الأقل للأعلى',
    priceDesc: 'السعر: من الأعلى للأقل',
  },
  pagination: {
    label: 'تنقل بين الصفحات',
    previous: 'السابق',
    next: 'التالي',
    position: (page: number, total: number) => `صفحة ${page} من ${total}`,
  },
  filters: {
    heading: 'تصفية',
    clear: 'مسح',
    category: 'الفئة',
    size: 'المقاس',
    color: 'اللون',
    activeCount: (count: number) =>
      plural(count, {
        zero: 'لا عوامل تصفية',
        one: 'عامل تصفية واحد',
        two: 'عاملا تصفية',
        few: 'عوامل تصفية',
        many: 'عامل تصفية',
        other: 'عامل تصفية',
      }),
  },
  product: {
    home: 'الرئيسية',
    size: 'المقاس',
    color: 'اللون',
    priceWas: 'كان',
    priceNow: 'الآن',
    savePercent: (percent: number) => `وفّر ${percent}%`,
    colorCount: (count: number) =>
      plural(count, {
        zero: 'لا ألوان',
        one: 'لون واحد',
        two: 'لونان',
        few: 'ألوان',
        many: 'لونًا',
        other: 'لون',
      }),
    noVariants: 'لا تتوفر خيارات لهذا المنتج بعد.',
    soldOutCombo: 'هذه التوليفة من المقاس واللون نفدت من المخزون.',
    lowStock: (count: number) => `لم يتبقَ سوى ${count} من هذا الخيار.`,
    selectOptions: 'اختر المقاس واللون',
    addToBag: 'أضف إلى الحقيبة',
    soldOut: 'نفدت الكمية',
    addedToBag: 'أُضيف إلى الحقيبة',
    viewBag: 'عرض الحقيبة',
    returnsNote: 'إرجاع خلال 30 يومًا',
    related: 'قد يعجبك أيضًا',
  },
  offers: {
    freeItemBanner: (buy: number, free: number, total: number) =>
      free === 1
        ? `اشترِ ${buy} واحصل على واحدة مجانًا — أرخص قطعة في كل ${total} علينا.`
        : `اشترِ ${buy} واحصل على ${free} مجانًا — أرخص ${free} قطع في كل ${total} علينا.`,
    freeDeliveryBanner: (amount: string) => `شحن مجاني لكل طلب تتجاوز قيمته ${amount}.`,
    freeItemLabel: (buy: number, free: number) => `اشترِ ${buy} واحصل على ${free} مجانًا`,
    freeItemEarned: (count: number) => `${pieces(count)} مجانًا في هذه الحقيبة.`,
    freeItemProgress: (count: number) => `أضف ${pieces(count)} أخرى فتصبح أرخص قطعة مجانية.`,
    /** Closes the corner popup. The icon is an X and says nothing on its own. */
    dismiss: 'إغلاق العرض',
  },
  cart: {
    loadingBag: 'جارٍ تحميل حقيبتك…',
    emptyHeading: 'حقيبتك فارغة',
    emptyBody: 'لا شيء هنا بعد — لنُصلح ذلك.',
    heading: 'حقيبتك',
    decrease: 'إنقاص الكمية',
    increase: 'زيادة الكمية',
    remove: 'إزالة',
    summary: 'ملخص الطلب',
    subtotal: 'المجموع الفرعي',
    shipping: 'الشحن',
    shippingAtCheckout: 'يُحتسب عند الدفع',
    free: 'مجاني',
    freeShippingProgress: (amount: string) => `أضف ${amount} لتحصل على شحن مجاني.`,
    freeShippingReached: 'طلبك مؤهل للشحن المجاني.',
    bagUpdated: 'جرى تحديث حقيبتك:',
    lineRemoved: (title: string, variant: string) => `${title} (${variant}) نفد وأُزيل من الحقيبة.`,
    linePriceChanged: (title: string, variant: string, from: string, to: string) =>
      `${title} (${variant}) تغيّر سعره من ${from} إلى ${to}.`,
    lineReduced: (title: string, variant: string, available: number) =>
      `${title} (${variant}) — لم يتبقَ سوى ${available}، لذا قُلّلت الكمية.`,
    total: 'الإجمالي',
    checkout: 'إتمام الشراء',
    redirecting: 'جارٍ التحويل إلى صفحة الدفع…',
    checkoutFailed: 'فشل إتمام الشراء.',
    genericError: 'حدث خطأ ما.',
  },
  checkout: {
    emptyBag: 'حقيبتك فارغة.',
    nothingPurchasable: 'لا توجد عناصر قابلة للشراء في حقيبتك.',
    couldNotStart: 'تعذّر بدء عملية الدفع. تأكد من إعداد Stripe.',
    bagChanged: 'تغيّرت حقيبتك أثناء غيابك. راجعها من فضلك قبل الدفع.',
    soldOutLine: (title: string, variant: string) => `${title} (${variant}) لم يعد متوفرًا.`,
    reducedLine: (title: string, variant: string, available: number) =>
      `${title} (${variant}) — لم يتبقَ سوى ${available}، لذا قُلّلت الكمية.`,
    freeShipping: 'شحن مجاني',
    standardShipping: 'شحن عادي',
  },
  orderConfirmed: {
    eyebrow: 'تم تأكيد الطلب',
    heading: 'شكرًا لك على طلبك',
    body: 'تمت عملية الدفع بنجاح وتم تسجيل طلبك. يمكنك مراجعته في أي وقت من لوحة التحكم.',
  },
  account: {
    signInTitle: 'تسجيل الدخول',
    signInSubtitle: 'أهلًا بعودتك. سجّل الدخول لعرض طلباتك.',
    signInMeta: 'تسجيل الدخول — متجر إيليت',
    registerTitle: 'إنشاء حساب',
    registerSubtitle: 'احفظ بياناتك وتابع طلباتك.',
    registerMeta: 'إنشاء حساب — متجر إيليت',
    heading: 'حسابك',
    signedInAs: 'مسجّل الدخول باسم',
    orderHistory: 'سجل الطلبات',
    backToAccount: 'العودة إلى حسابك',
    lastName: 'اسم العائلة',
    yourDetails: 'بياناتك',
    saveChanges: 'حفظ التغييرات',
    saving: 'جارٍ الحفظ…',
    saved: 'تم الحفظ.',
    profileFailed: 'تعذّر حفظ بياناتك.',
    changePassword: 'تغيير كلمة المرور',
    currentPassword: 'كلمة المرور الحالية',
    passwordChanged: 'تم تغيير كلمة المرور.',
    passwordChangeFailed: 'تعذّر تغيير كلمة المرور.',
    currentPasswordWrong: 'كلمة المرور الحالية غير صحيحة.',
    deliveryAddress: 'عنوان التوصيل',
    viewOrder: 'عرض الطلب',
    noOrders: 'لم تقم بأي طلبات بعد.',
    orderNumber: (id: number | string) => `طلب رقم ${id}`,
    itemCount: items,
    signOut: 'تسجيل الخروج',
    signingOut: 'جارٍ تسجيل الخروج…',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    firstName: 'الاسم الأول',
    passwordHint: '8 أحرف على الأقل.',
    signingIn: 'جارٍ تسجيل الدخول…',
    creatingAccount: 'جارٍ إنشاء الحساب…',
    newHere: 'جديد هنا؟',
    createOne: 'أنشئ حسابًا',
    haveAccount: 'لديك حساب بالفعل؟',
    invalidCredentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    loginFailed: 'فشل تسجيل الدخول.',
    createFailed: 'تعذّر إنشاء الحساب.',
    emailTaken: 'هذا البريد الإلكتروني له حساب بالفعل. سجّل الدخول، أو أعد تعيين كلمة المرور.',
    createdPleaseSignIn: 'تم إنشاء الحساب — يُرجى تسجيل الدخول.',
    registrationFailed: 'فشل التسجيل.',
    forgotPassword: 'نسيت كلمة المرور؟',
    forgotTitle: 'إعادة تعيين كلمة المرور',
    forgotSubtitle: 'أدخل بريدك الإلكتروني وسنرسل لك رابطًا لتعيين كلمة مرور جديدة.',
    forgotMeta: 'إعادة تعيين كلمة المرور — متجر إيليت',
    sendResetLink: 'إرسال رابط الاستعادة',
    sendingResetLink: 'جارٍ الإرسال…',
    resetLinkSent:
      'إذا كان هناك حساب مرتبط بهذا البريد، فسيصلك رابط الاستعادة. تفقّد بريدك الوارد.',
    resetRequestFailed: 'تعذّر إرسال رابط الاستعادة. يُرجى المحاولة مرة أخرى.',
    backToSignIn: 'العودة إلى تسجيل الدخول',
    resetTitle: 'اختر كلمة مرور جديدة',
    resetSubtitle: 'اختر كلمة مرور لم تستخدمها من قبل.',
    resetMeta: 'اختر كلمة مرور جديدة — متجر إيليت',
    newPassword: 'كلمة المرور الجديدة',
    confirmPassword: 'تأكيد كلمة المرور',
    passwordsDoNotMatch: 'كلمتا المرور غير متطابقتين.',
    updatePassword: 'تحديث كلمة المرور',
    updatingPassword: 'جارٍ التحديث…',
    resetFailed: 'تعذّر إعادة تعيين كلمة المرور. ربما انتهت صلاحية الرابط.',
    resetTokenMissing: 'رابط الاستعادة غير صالح. اطلب رابطًا جديدًا.',
    requestNewLink: 'اطلب رابطًا جديدًا',
  },
  orderStatus: {
    pending: 'بانتظار الدفع',
    paid: 'مدفوع',
    fulfilled: 'تم التنفيذ',
    cancelled: 'ملغى',
  },
  footer: {
    tagline: 'قطع أساسية عصرية لخزانتك، صُنعت لتدوم.',
    shopAll: 'تسوّق الكل',
    followUs: 'تابعنا',
    rights: (year: number | string, brand: string) => `© ${year} ${brand}. جميع الحقوق محفوظة.`,
  },
  colors: {
    white: 'أبيض',
    black: 'أسود',
    navy: 'كحلي',
    blue: 'أزرق',
    indigo: 'نيلي',
    grey: 'رمادي',
    gray: 'رمادي',
    charcoal: 'فحمي',
    sand: 'رملي',
    beige: 'بيج',
    cream: 'كريمي',
    khaki: 'كاكي',
    brown: 'بني',
    olive: 'زيتوني',
    green: 'أخضر',
    red: 'أحمر',
    pink: 'وردي',
    yellow: 'أصفر',
    orange: 'برتقالي',
    purple: 'بنفسجي',
  } as Record<string, string>,
} satisfies Dictionary
