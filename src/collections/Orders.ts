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
          name: 'total',
          type: 'number',
          required: true,
          min: 0,
          label: { en: 'Total', ar: 'الإجمالي' },
          admin: {
            description: { en: 'Order total in USD.', ar: 'إجمالي الطلب بالدولار الأمريكي.' },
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
