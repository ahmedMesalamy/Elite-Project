import type { CollectionConfig } from 'payload'

// Storefront shoppers. Separate from `Users` (admin staff) so customers can
// authenticate on the site but never access the /admin panel.
export const Customers: CollectionConfig = {
  slug: 'customers',
  auth: true, // adds email + password + login/logout/me endpoints
  admin: {
    useAsTitle: 'email',
    group: 'Shop',
  },
  access: {
    // Anyone can sign up.
    create: () => true,
    // Customers can read/update only themselves; admins can do anything.
    read: ({ req: { user } }) => {
      if (!user) return false
      if (user.collection === 'users') return true
      return { id: { equals: user.id } }
    },
    update: ({ req: { user } }) => {
      if (!user) return false
      if (user.collection === 'users') return true
      return { id: { equals: user.id } }
    },
    delete: ({ req: { user } }) => Boolean(user && user.collection === 'users'),
  },
  fields: [
    // email + password are added automatically by `auth: true`.
    {
      type: 'row',
      fields: [
        { name: 'firstName', type: 'text' },
        { name: 'lastName', type: 'text' },
      ],
    },
  ],
}
