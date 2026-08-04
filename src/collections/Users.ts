import type { CollectionConfig } from 'payload'

import {
  localeFromRequest,
  resetPasswordEmailHTML,
  resetPasswordSubject,
  SERVER_URL,
} from '@/lib/email'

export const Users: CollectionConfig = {
  slug: 'users',
  labels: {
    singular: { en: 'Admin user', ar: 'مستخدم إداري' },
    plural: { en: 'Admin users', ar: 'المستخدمون الإداريون' },
  },
  admin: {
    useAsTitle: 'email',
    group: { en: 'Staff', ar: 'الفريق' },
  },
  auth: {
    forgotPassword: {
      // Payload's default template is unstyled and its link is built from the
      // request host; pin it to serverURL so the mail works behind Docker or a
      // proxy, where the internal host is not the one staff can reach.
      generateEmailSubject: (args) => resetPasswordSubject(localeFromRequest(args?.req)),
      generateEmailHTML: (args) =>
        resetPasswordEmailHTML({
          locale: localeFromRequest(args?.req),
          url: `${SERVER_URL}/admin/reset/${args?.token ?? ''}`,
        }),
    },
  },
  fields: [
    // Email added by default
    // Add more fields as needed
  ],
}
