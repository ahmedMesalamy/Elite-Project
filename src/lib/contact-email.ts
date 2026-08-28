import type { Payload } from 'payload'

import { type Locale, LOCALE_DIR } from '@/i18n/config'

import type { ContactDetails } from './contact-form'
import { resolveOrderNotification } from './order-notifications'

/**
 * Who receives a message from the contact page, and what that email looks like.
 *
 * ## Where it goes
 *
 * Site Settings → Contact has an optional address. Left empty — which is the
 * expected case — a message goes wherever a new order goes, and that chain is
 * reused rather than re-implemented: the Orders tab, then
 * `ORDER_NOTIFICATION_EMAIL`, then the oldest admin account, which by
 * definition exists because somebody had to create it to reach the panel. So
 * "where do I get emails" stays one answer and one place to keep up to date.
 */
export async function resolveContactRecipients(payload: Payload): Promise<string[]> {
  // Uncached and read fresh: this runs once per message, and an owner who has
  // just changed the address should not have to wait out a cache entry to find
  // out whether it worked.
  const settings = await payload.findGlobal({ slug: 'site-settings', depth: 0 })
  const configured = settings?.contactEmail?.trim().toLowerCase()
  if (configured && /^[^@\s]+@[^@\s.]+\.[^@\s]+$/.test(configured)) return [configured]

  const { recipients } = await resolveOrderNotification(payload)
  return recipients
}

type ContactEmailCopy = {
  subject: (subject: string) => string
  heading: string
  intro: string
  name: string
  email: string
  phone: string
  subjectLabel: string
  message: string
  replyHint: string
  none: string
}

const COPY: Record<Locale, ContactEmailCopy> = {
  en: {
    subject: (subject) => `Contact form: ${subject}`,
    heading: 'A message from your website',
    intro: 'Somebody has written to you through the contact page.',
    name: 'Name',
    email: 'Email',
    phone: 'Phone',
    subjectLabel: 'Subject',
    message: 'Message',
    replyHint: 'Replying to this email goes straight to them.',
    none: '—',
  },
  ar: {
    subject: (subject) => `نموذج الاتصال: ${subject}`,
    heading: 'رسالة من موقعك',
    intro: 'وصلتك رسالة عبر صفحة الاتصال في موقعك.',
    name: 'الاسم',
    email: 'البريد الإلكتروني',
    phone: 'الهاتف',
    subjectLabel: 'الموضوع',
    message: 'الرسالة',
    replyHint: 'الرد على هذه الرسالة يصل إليهم مباشرة.',
    none: '—',
  },
}

export const contactEmailSubject = (locale: Locale, subject: string): string =>
  COPY[locale].subject(subject)

/**
 * Escapes text on its way into the email body.
 *
 * The whole message is written by a member of the public, so every value below
 * goes through this. Mail clients are HTML renderers, and an unescaped `<` in
 * somebody's message is at best a mangled email and at worst markup the shop
 * owner's client tries to honour.
 */
const escape = (value: string): string =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Keeps the sender's paragraph breaks, which a `<td>` would otherwise collapse. */
const paragraphs = (value: string): string => escape(value).replace(/\r?\n/g, '<br />')

/**
 * The message, as an email to the shop.
 *
 * Table-based layout with inline styles, matching the reset and order emails —
 * mail clients strip `<style>` blocks and have no flexbox, so this is the
 * format that survives them.
 */
export function contactEmailHTML(details: ContactDetails, locale: Locale): string {
  const copy = COPY[locale]
  const dir = LOCALE_DIR[locale]
  const align = dir === 'rtl' ? 'right' : 'left'

  const row = (label: string, value: string) => `
    <tr>
      <td style="padding:0 0 4px;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;color:#a8a29e;">${label}</td>
    </tr>
    <tr>
      <td style="padding:0 0 16px;font-size:15px;line-height:1.6;color:#1c1917;">${value}</td>
    </tr>`

  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
            <tr>
              <td style="padding:32px;text-align:${align};" dir="${dir}">
                <h1 style="margin:0 0 8px;font-size:22px;font-weight:600;color:#1c1917;">${copy.heading}</h1>
                <p style="margin:0 0 28px;font-size:14px;line-height:1.6;color:#78716c;">${copy.intro}</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  ${row(copy.name, escape(details.name))}
                  ${row(copy.email, `<a href="mailto:${escape(details.email)}" style="color:#1c1917;">${escape(details.email)}</a>`)}
                  ${row(copy.phone, details.phone ? `<a href="tel:${escape(details.phone.replace(/[^\d+]/g, ''))}" style="color:#1c1917;" dir="ltr">${escape(details.phone)}</a>` : copy.none)}
                  ${row(copy.subjectLabel, escape(details.subject))}
                  ${row(copy.message, paragraphs(details.message))}
                </table>
                <p style="margin:12px 0 0;font-size:13px;line-height:1.6;color:#a8a29e;">${copy.replyHint}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}
