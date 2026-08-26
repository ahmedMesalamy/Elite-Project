import type { CollectionConfig } from 'payload'

import { restockOrder } from '../lib/inventory'

export const Orders: CollectionConfig = {
  slug: 'orders',
  labels: {
    singular: { en: 'Order', ar: 'طلب' },
    plural: { en: 'Orders', ar: 'الطلبات' },
  },
  admin: {
    // Whoever is working the phone needs the name and number in the list, not
    // one click into each order — that is the whole job while payment is off.
    defaultColumns: ['id', 'status', 'customerName', 'phone', 'total', 'createdAt'],
    group: { en: 'Shop', ar: 'المتجر' },
    description: {
      en: 'Online payment is off, so every order arrives as a request to be confirmed by phone. Move it along the statuses as you go — cancelling one puts its items back into stock automatically.',
      ar: 'الدفع الإلكتروني متوقف، لذا يصل كل طلب كطلب يحتاج تأكيدًا هاتفيًا. حدّث الحالة أثناء تقدّم الطلب — وإلغاء أي طلب يعيد قطعه إلى المخزون تلقائيًا.',
    },
  },
  access: {
    // Admins see all orders; a logged-in customer sees only their own.
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.collection === 'users') return true
      return { customer: { equals: user.id } }
    },
    delete: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
    // Orders are only ever *created* by our server code (the checkout routes),
    // which uses the Local API and bypasses this. Blocking it stops a shopper
    // POSTing an order of their own price to the REST API.
    create: () => false,
    // Staff, on the other hand, have to be able to update: working an order
    // through "confirmed → out for delivery → delivered" by hand is what the
    // whole workflow is while payments are off. Customers still cannot — this
    // returns false for the `customers` collection — so nobody can move their
    // own order to paid.
    update: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
  },
  hooks: {
    afterChange: [
      /**
       * Puts the items back when an order is cancelled.
       *
       * Stock is taken at the moment an order is placed, because with no
       * payment gate the alternative is selling the last shirt to five people
       * and finding out on the fifth phone call. The flip side is that
       * cancellations are now routine — a shopper who does not answer, an
       * address that cannot be reached — and without this the shop's stock
       * would drain one abandoned order at a time until everything read
       * "Sold out" with a full stockroom.
       *
       * `stockAdjusted` is what makes this safe rather than a guess: only an
       * order whose items were actually deducted gets them back, so cancelling
       * an unpaid Stripe order (which never deducted anything) does not invent
       * inventory. Clearing the flag afterwards makes a second cancellation —
       * a double-click, a re-save — a no-op.
       */
      async ({ doc, previousDoc, req, context }) => {
        // Our own write-back below re-enters this hook; this is where it stops.
        if (context?.skipStockSync) return

        const justCancelled = doc.status === 'cancelled' && previousDoc?.status !== 'cancelled'
        if (!justCancelled || !doc.stockAdjusted) return

        await restockOrder(req.payload, doc.items, req)
        await req.payload.update({
          collection: 'orders',
          id: doc.id,
          data: { stockAdjusted: false },
          context: { skipStockSync: true },
          // Same transaction as the status change, so an order cannot end up
          // cancelled with its items still held.
          req,
        })
      },
    ],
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
          admin: {
            description: {
              en: 'A new order starts as “awaiting confirmation”. Cancelling returns its items to stock.',
              ar: 'يبدأ الطلب الجديد بحالة «بانتظار التأكيد». الإلغاء يعيد قطعه إلى المخزون.',
            },
          },
          // In workflow order, so the dropdown reads as the path an order takes
          // rather than as an alphabetised set of states. The first four are
          // the manual flow; `paid` is where a cash-on-delivery order lands
          // when the courier hands the money over, and where a Stripe order
          // would start if online payment is switched back on.
          options: [
            { label: { en: 'Awaiting confirmation', ar: 'بانتظار التأكيد' }, value: 'pending' },
            { label: { en: 'Confirmed by phone', ar: 'تم التأكيد هاتفيًا' }, value: 'confirmed' },
            { label: { en: 'Out for delivery', ar: 'في الطريق للتوصيل' }, value: 'shipped' },
            { label: { en: 'Paid', ar: 'مدفوع' }, value: 'paid' },
            { label: { en: 'Delivered', ar: 'تم التسليم' }, value: 'fulfilled' },
            { label: { en: 'Cancelled', ar: 'ملغى' }, value: 'cancelled' },
          ],
        },
        {
          name: 'paymentMethod',
          type: 'select',
          defaultValue: 'cod',
          label: { en: 'Payment', ar: 'الدفع' },
          options: [
            { label: { en: 'Cash on delivery', ar: 'الدفع عند الاستلام' }, value: 'cod' },
            { label: { en: 'Card (Stripe)', ar: 'بطاقة (Stripe)' }, value: 'stripe' },
          ],
          admin: {
            description: {
              en: 'How this order is meant to be paid for. Everything placed while online payment is off is cash on delivery.',
              ar: 'طريقة دفع هذا الطلب. كل ما يُطلب أثناء إيقاف الدفع الإلكتروني يكون دفعًا عند الاستلام.',
            },
          },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'customerName',
          type: 'text',
          label: { en: 'Name', ar: 'الاسم' },
          admin: {
            description: {
              en: 'Who to ask for on the phone.',
              ar: 'الشخص المطلوب عند الاتصال.',
            },
          },
        },
        {
          name: 'phone',
          type: 'text',
          label: { en: 'Phone', ar: 'رقم الهاتف' },
          admin: {
            description: {
              en: 'The number the shopper gave at checkout — the one to call to confirm this order.',
              ar: 'الرقم الذي أدخله المتسوّق عند إتمام الطلب — وهو الرقم الذي تتصل به للتأكيد.',
            },
          },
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
          en: 'Filled in by the shopper on the checkout page. The governorate is what set the delivery charge on this order.',
          ar: 'يملؤه المتسوّق في صفحة إتمام الطلب. المحافظة هي ما حدّد رسوم التوصيل في هذا الطلب.',
        },
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'governorate',
              type: 'relationship',
              relationTo: 'governorates',
              label: { en: 'Governorate', ar: 'المحافظة' },
              admin: {
                description: {
                  en: 'Open it to see the delivery charge this order was priced against.',
                  ar: 'افتحها لمعرفة رسوم التوصيل التي سُعّر بها هذا الطلب.',
                },
              },
            },
            {
              name: 'state',
              type: 'text',
              label: { en: 'Governorate (as ordered)', ar: 'المحافظة (وقت الطلب)' },
              admin: {
                description: {
                  en: 'The governorate’s name copied down when the order was placed, so a past order still says where it was going even if that row is later renamed or deleted.',
                  ar: 'اسم المحافظة كما نُسخ وقت الطلب، حتى يظل الطلب القديم يوضّح وجهته حتى لو أُعيدت تسمية الصف أو حُذف لاحقًا.',
                },
              },
            },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'city', type: 'text', label: { en: 'City / area', ar: 'المدينة / المنطقة' } },
            { name: 'postalCode', type: 'text', label: { en: 'Postal code', ar: 'الرمز البريدي' } },
          ],
        },
        {
          name: 'line1',
          type: 'text',
          label: { en: 'Street address', ar: 'عنوان الشارع' },
        },
        {
          name: 'line2',
          type: 'text',
          label: { en: 'Building, floor, apartment', ar: 'المبنى والطابق والشقة' },
        },
        {
          name: 'landmark',
          type: 'text',
          label: { en: 'Nearest landmark', ar: 'أقرب علامة مميزة' },
          admin: {
            description: {
              en: 'Optional, and often the part that actually gets the courier to the door.',
              ar: 'اختياري، وغالبًا ما يكون هو ما يوصل المندوب إلى الباب فعلًا.',
            },
          },
        },
        { name: 'country', type: 'text', label: { en: 'Country', ar: 'الدولة' } },
      ],
    },
    {
      name: 'notes',
      type: 'textarea',
      label: { en: 'Delivery notes', ar: 'ملاحظات التوصيل' },
      admin: {
        description: {
          en: 'Anything the shopper added at checkout — a preferred delivery window, a second phone number, directions.',
          ar: 'ما أضافه المتسوّق عند إتمام الطلب — وقت توصيل مفضّل، رقم هاتف آخر، أو إرشادات للوصول.',
        },
      },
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
      name: 'stockAdjusted',
      type: 'checkbox',
      defaultValue: false,
      label: { en: 'Items deducted from stock', ar: 'خُصمت القطع من المخزون' },
      admin: {
        position: 'sidebar',
        readOnly: true,
        description: {
          en: 'Bookkeeping, kept by the shop rather than by you: ticked while this order is holding its items, cleared once cancelling has handed them back. Un-cancelling an order does not take them again — adjust the product’s stock yourself if you revive one.',
          ar: 'سجلّ داخلي يحفظه المتجر لا أنت: مُحدَّد ما دام الطلب يحجز قطعه، ويُلغى بعد أن يعيدها الإلغاء. التراجع عن الإلغاء لا يخصمها مجددًا — عدّل مخزون المنتج بنفسك إذا أعدت تفعيل طلب.',
        },
      },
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
