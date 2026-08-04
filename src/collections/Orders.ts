import type { CollectionConfig } from 'payload'

export const Orders: CollectionConfig = {
  slug: 'orders',
  admin: {
    defaultColumns: ['id', 'email', 'status', 'total', 'createdAt'],
    group: 'Shop',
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
          options: [
            { label: 'Pending payment', value: 'pending' },
            { label: 'Paid', value: 'paid' },
            { label: 'Fulfilled', value: 'fulfilled' },
            { label: 'Cancelled', value: 'cancelled' },
          ],
        },
        { name: 'email', type: 'email' },
      ],
    },
    {
      name: 'customer',
      type: 'relationship',
      relationTo: 'customers',
      admin: { position: 'sidebar', description: 'Set when a signed-in customer checks out.' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'total',
          type: 'number',
          required: true,
          min: 0,
          admin: { description: 'Order total in USD.' },
        },
        { name: 'currency', type: 'text', defaultValue: 'usd' },
      ],
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      admin: { description: 'A snapshot of what was purchased (kept even if the product changes later).' },
      fields: [
        { name: 'product', type: 'relationship', relationTo: 'products' },
        {
          type: 'row',
          fields: [
            { name: 'title', type: 'text', required: true },
            { name: 'size', type: 'text' },
            { name: 'color', type: 'text' },
          ],
        },
        {
          type: 'row',
          fields: [
            { name: 'quantity', type: 'number', required: true, min: 1 },
            { name: 'unitPrice', type: 'number', required: true, min: 0 },
            { name: 'lineTotal', type: 'number', required: true, min: 0 },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        { name: 'stripeCheckoutSessionId', type: 'text', admin: { readOnly: true } },
        { name: 'stripePaymentIntentId', type: 'text', admin: { readOnly: true } },
      ],
    },
  ],
}
