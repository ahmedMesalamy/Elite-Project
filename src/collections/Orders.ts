import type { CollectionConfig } from 'payload'

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: {
    singular: { en: 'Order', ar: 'طلب' },
    plural: { en: 'Orders', ar: 'الطلبات' },
  },
  admin: {
    defaultColumns: ['id', 'email', 'status', 'total', 'createdAt'],
    group: { en: 'Shop', ar: 'المتجر' },
  },
  access: {
    // Admins see all orders; a logged-in customer sees only their own.
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.collection === 'users') return true
      return { customer: { equals: user.id } }
    },
    delete: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
    // Created/updated only by our server code (Stripe checkout + webhook), which
    // uses the Local API and bypasses these. Blocking here stops external writes.
    create: () => false,
    update: () => false,
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'status',
          type: 'select',
          required: true,
          defaultValue: 'pending',
          label: { en: 'Status', ar: 'الحالة' },
          options: [
            { label: { en: 'Pending payment', ar: 'بانتظار الدفع' }, value: 'pending' },
            { label: { en: 'Paid', ar: 'مدفوع' }, value: 'paid' },
            { label: { en: 'Fulfilled', ar: 'تم التنفيذ' }, value: 'fulfilled' },
            { label: { en: 'Cancelled', ar: 'ملغى' }, value: 'cancelled' },
          ],
        },
        { name: 'email', type: 'email', label: { en: 'Email', ar: 'البريد الإلكتروني' } },
      ],
    },
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      label: { en: 'Customer', ar: 'العميل' },
      admin: {
        position: 'sidebar',
        description: {
          en: 'Set when a signed-in customer checks out.',
          ar: 'يُملأ عندما يُتم عميل مسجّل الدخول عملية الشراء.',
        },
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'subtotal',
          type: 'number',
          min: 0,
          label: { en: 'Goods subtotal', ar: 'مجموع البضاعة' },
          admin: {
            description: {
              en: 'The items only, before delivery. Blank on orders placed before delivery was charged.',
              ar: 'العناصر فقط قبل الشحن. فارغ في الطلبات التي سبقت احتساب الشحن.',
            },
          },
        },
        {
          name: 'discount',
          type: 'number',
          min: 0,
          label: { en: 'Offer discount', ar: 'خصم العرض' },
          admin: {
            description: {
              en: 'What the buy-several-get-one-free offer took off, if it was running when this order was placed. Blank or zero means it was not.',
              ar: 'ما خصمه عرض «اشترِ عدة قطع واحصل على واحدة مجانًا» إن كان مفعَّلًا وقت الطلب. الفراغ أو الصفر يعني أنه لم يكن كذلك.',
            },
          },
        },
        {
          name: 'shipping',
          type: 'number',
          min: 0,
          label: { en: 'Delivery', ar: 'الشحن' },
          admin: {
            description: {
              en: 'Zero once the order reaches the free-delivery threshold.',
              ar: 'صفر عندما يبلغ الطلب حد الشحن المجاني.',
            },
          },
        },
        {
          name: 'total',
          type: 'number',
          required: true,
          min: 0,
          label: { en: 'Total', ar: 'الإجمالي' },
          admin: {
            description: {
              en: 'Goods, less any offer discount, plus delivery — what the customer paid.',
              ar: 'البضاعة ناقص خصم العرض زائد الشحن — ما دفعه العميل.',
            },
          },
        },
        {
          name: 'currency',
          type: 'text',
          defaultValue: 'usd',
          label: { en: 'Currency', ar: 'العملة' },
        },
      ],
    },
    {
      name: 'locale',
      type: 'select',
      defaultValue: 'en',
      options: [
        { label: 'English', value: 'en' },
        { label: 'العربية', value: 'ar' },
      ],
      label: { en: 'Language', ar: 'اللغة' },
      admin: {
        position: 'sidebar',
        description: {
          en: 'The language the customer checked out in. Transactional email about this order is written in it.',
          ar: 'اللغة التي أتمّ بها العميل الشراء. تُكتب رسائل هذا الطلب بها.',
        },
      },
    },
    {
      name: 'shippingAddress',
      type: 'group',
      label: { en: 'Delivery address', ar: 'عنوان التوصيل' },
      admin: {
        description: {
          en: 'Collected and validated by Stripe during checkout, then copied here when payment succeeds. Empty until then.',
          ar: 'يجمعه Stripe ويتحقق منه أثناء الدفع، ثم يُنسخ هنا عند نجاح العملية. يبقى فارغًا قبل ذلك.',
        },
      },
      fields: [
        { name: 'name', type: 'text', label: { en: 'Recipient', ar: 'المستلم' } },
        { name: 'line1', type: 'text', label: { en: 'Address', ar: 'العنوان' } },
        { name: 'line2', type: 'text', label: { en: 'Address line 2', ar: 'تتمة العنوان' } },
        {
          type: 'row',
          fields: [
            { name: 'city', type: 'text', label: { en: 'City', ar: 'المدينة' } },
            { name: 'state', type: 'text', label: { en: 'Governorate', ar: 'المحافظة' } },
            { name: 'postalCode', type: 'text', label: { en: 'Postal code', ar: 'الرمز البريدي' } },
            { name: 'country', type: 'text', label: { en: 'Country', ar: 'الدولة' } },
          ],
        },
        { name: 'phone', type: 'text', label: { en: 'Phone', ar: 'الهاتف' } },
      ],
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      label: { en: 'Items', ar: 'العناصر' },
      labels: {
        singular: { en: 'Item', ar: 'عنصر' },
        plural: { en: 'Items', ar: 'العناصر' },
      },
      admin: {
        description: {
          en: 'A snapshot of what was purchased (kept even if the product changes later).',
          ar: 'لقطة لما تم شراؤه (تبقى كما هي حتى لو تغيّر المنتج لاحقًا).',
        },
      },
      fields: [
        {
          name: 'product',
          type: 'relationship',
          relationTo: 'products',
          label: { en: 'Product', ar: 'المنتج' },
        },
        {
          type: 'row',
          fields: [
            {
              name: 'title',
              type: 'text',
              required: true,
              label: { en: 'Title', ar: 'الاسم' },
            },
            { name: 'size', type: 'text', label: { en: 'Size', ar: 'المقاس' } },
            { name: 'color', type: 'text', label: { en: 'Color', ar: 'اللون' } },
          ],
        },
        {
          type: 'row',
          fields: [
            {
              name: 'quantity',
              type: 'number',
              required: true,
              min: 1,
              label: { en: 'Quantity', ar: 'الكمية' },
            },
            {
              name: 'unitPrice',
              type: 'number',
              required: true,
              min: 0,
              label: { en: 'Unit price', ar: 'سعر الوحدة' },
            },
            {
              name: 'lineTotal',
              type: 'number',
              required: true,
              min: 0,
              label: { en: 'Line total', ar: 'إجمالي السطر' },
            },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'stripeCheckoutSessionId',
          type: 'text',
          label: { en: 'Stripe checkout session ID', ar: 'معرّف جلسة الدفع في Stripe' },
          admin: { readOnly: true },
        },
        {
          name: 'stripePaymentIntentId',
          type: 'text',
          label: { en: 'Stripe payment intent ID', ar: 'معرّف نية الدفع في Stripe' },
          admin: { readOnly: true },
        },
      ],
    },
  ],
}
