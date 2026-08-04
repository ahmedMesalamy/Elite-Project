import type { CollectionConfig } from 'payload'

import { withLocale } from '@/i18n/config'
import {
  localeFromRequest,
  resetPasswordEmailHTML,
  resetPasswordSubject,
  SERVER_URL,
} from '@/lib/email'

// Storefront shoppers. Separate from `Users` (admin staff) so customers can
// authenticate on the site but never access the /admin panel.
export const Customers: CollectionConfig = {
  slug: 'customers',
  labels: {
    singular: { en: 'Customer', ar: 'عميل' },
    plural: { en: 'Customers', ar: 'العملاء' },
  },
  // adds email + password + login/logout/me/forgot-password/reset-password endpoints
  auth: {
    forgotPassword: {
      // Customers have no business landing in /admin, which is where Payload's
      // default reset link points — send them to the storefront form instead,
      // in whichever language they were browsing.
      generateEmailSubject: (args) => resetPasswordSubject(localeFromRequest(args?.req)),
      generateEmailHTML: (args) => {
        const locale = localeFromRequest(args?.req)
        const path = withLocale(locale, '/account/reset-password')
        return resetPasswordEmailHTML({
          locale,
          url: `${SERVER_URL}${path}?token=${encodeURIComponent(args?.token ?? '')}`,
        })
      },
    },
  },
  admin: {
    useAsTitle: 'email',
    group: { en: 'Shop', ar: 'المتجر' },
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
        { name: 'firstName', type: 'text', label: { en: 'First name', ar: 'الاسم الأول' } },
        { name: 'lastName', type: 'text', label: { en: 'Last name', ar: 'اسم العائلة' } },
      ],
    },
  ],
}
