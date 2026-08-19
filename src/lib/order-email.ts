import type { Payload } from 'payload'

import { LOCALE_DIR, type Locale, toLocale } from '@/i18n'
import type { Order } from '@/payload-types'

import { colorLabel } from './colors'
import { formatPrice } from './format'

/**
 * The "we got your order" email, sent from the Stripe webhook once payment
 * succeeds.
 *
 * Written in the language the shopper checked out in — the order records its
 * own locale for exactly this reason, since the webhook arrives from Stripe
 * with no browser, no cookie and no Accept-Language to infer it from.
 *
 * Same table-and-inline-styles construction as the password-reset email: email
 * clients strip <style> blocks and have no flexbox.
 */

type OrderEmailCopy = {
  subject: (orderNumber: string) => string
  heading: string
  body: string
  itemsHeading: string
  subtotal: string
  discount: string
  shipping: string
  free: string
  total: string
  deliveryHeading: string
  footer: string
}

const COPY: Record<Locale, OrderEmailCopy> = {
  en: {
    subject: (orderNumber) => `Order ${orderNumber} confirmed — Elite Store`,
    heading: 'Thank you for your order',
    body: 'We have received your payment and your order is being prepared. Here is what you bought.',
    itemsHeading: 'Your order',
    subtotal: 'Subtotal',
    discount: 'Offer discount',
    shipping: 'Delivery',
    free: 'Free',
    total: 'Total',
    deliveryHeading: 'Delivering to',
    footer: 'Questions about this order? Reply to this email and we will help.',
  },
  ar: {
    subject: (orderNumber) => `تم تأكيد الطلب ${orderNumber} — متجر إيليت`,
    heading: 'شكرًا لك على طلبك',
    body: 'استلمنا دفعتك ويجري تجهيز طلبك. إليك ما اشتريته.',
    itemsHeading: 'طلبك',
    subtotal: 'المجموع الفرعي',
    discount: 'خصم العرض',
    shipping: 'الشحن',
    free: 'مجاني',
    total: 'الإجمالي',
    deliveryHeading: 'التوصيل إلى',
    footer: 'لديك سؤال عن هذا الطلب؟ ردّ على هذه الرسالة وسنساعدك.',
  },
}

const escapeHtml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ??
      character,
  )

/** Sends the confirmation for a paid order. Resolves quietly if there is no address to send to. */
export async function sendOrderConfirmation(payload: Payload, order: Order): Promise<void> {
  const to = order.email ?? (typeof order.customer === 'object' ? order.customer?.email : null)
  if (!to) return

  const locale = toLocale(order.locale ?? undefined)

  await payload.sendEmail({
    to,
    subject: COPY[locale].subject(`#${order.id}`),
    html: orderConfirmationHTML(order, locale),
  })
}

export function orderConfirmationHTML(order: Order, locale: Locale): string {
  const copy = COPY[locale]
  const dir = LOCALE_DIR[locale]
  const align = dir === 'rtl' ? 'right' : 'left'
  const opposite = dir === 'rtl' ? 'left' : 'right'

  const rows = (order.items ?? [])
    .map((item) => {
      const variant = [item.size?.toUpperCase(), item.color ? colorLabel(item.color, locale) : null]
        .filter(Boolean)
        .join(' / ')
      return `<tr>
        <td style="padding:8px 0;font-size:14px;color:#1c1917;text-align:${align};">
          ${escapeHtml(item.title)}
          <span style="color:#78716c;">${variant ? `— ${escapeHtml(variant)}` : ''} × ${item.quantity}</span>
        </td>
        <td style="padding:8px 0;font-size:14px;color:#1c1917;text-align:${opposite};white-space:nowrap;">
          ${escapeHtml(formatPrice(item.lineTotal ?? 0, locale))}
        </td>
      </tr>`
    })
    .join('')

  // Orders placed before delivery was charged have no subtotal recorded; the
  // total is the only figure that was ever true for them.
  const subtotal = order.subtotal ?? order.total
  const shipping = order.shipping ?? 0
  // Likewise for orders placed before the offers existed, and for every order
  // placed while the free-item offer was switched off.
  const discount = order.discount ?? 0

  const summaryRow = (label: string, value: string, bold = false, tone = '#1c1917') => `<tr>
      <td style="padding:4px 0;font-size:14px;color:${bold ? '#1c1917' : '#57534e'};font-weight:${bold ? '600' : '400'};text-align:${align};">${label}</td>
      <td style="padding:4px 0;font-size:14px;color:${tone};font-weight:${bold ? '600' : '400'};text-align:${opposite};white-space:nowrap;">${value}</td>
    </tr>`

  const address = order.shippingAddress
  const addressBlock =
    address?.line1 || address?.city
      ? `<p style="margin:24px 0 4px;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;color:#78716c;">${copy.deliveryHeading}</p>
         <p style="margin:0;font-size:14px;line-height:1.6;color:#57534e;">
           ${[
             address.name,
             address.line1,
             address.line2,
             [address.city, address.state, address.postalCode].filter(Boolean).join(' '),
             address.country,
           ]
             .filter(Boolean)
             .map((line) => escapeHtml(String(line)))
             .join('<br />')}
         </p>`
      : ''

  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
            <tr>
              <td style="padding:32px;text-align:${align};" dir="${dir}">
                <p style="margin:0 0 24px;font-size:13px;letter-spacing:0.18em;text-transform:uppercase;color:#78716c;">Elite Store</p>
                <h1 style="margin:0 0 16px;font-size:24px;font-weight:600;color:#1c1917;">${copy.heading}</h1>
                <p style="margin:0 0 8px;font-size:15px;line-height:1.6;color:#57534e;">${copy.body}</p>
                <p style="margin:0 0 24px;font-size:14px;color:#78716c;" dir="ltr">#${order.id}</p>

                <p style="margin:0 0 8px;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;color:#78716c;">${copy.itemsHeading}</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e7e5e4;border-bottom:1px solid #e7e5e4;">
                  ${rows}
                </table>

                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
                  ${summaryRow(copy.subtotal, escapeHtml(formatPrice(subtotal, locale)))}
                  ${
                    // Only shown when the offer actually took something off, so a
                    // receipt never carries a line reading "Offer discount $0.00"
                    // and inviting the question of which offer that was.
                    discount > 0
                      ? summaryRow(
                          copy.discount,
                          // `dir="ltr"` on the cell so the minus stays on the
                          // left of the number in Arabic mail too — email
                          // clients have no `unicode-bidi: isolate` to lean on.
                          `<span dir="ltr">−${escapeHtml(formatPrice(discount, locale))}</span>`,
                          false,
                          '#047857',
                        )
                      : ''
                  }
                  ${summaryRow(copy.shipping, shipping === 0 ? copy.free : escapeHtml(formatPrice(shipping, locale)))}
                  ${summaryRow(copy.total, escapeHtml(formatPrice(order.total, locale)), true)}
                </table>

                ${addressBlock}

                <p style="margin:32px 0 0;font-size:13px;line-height:1.6;color:#a8a29e;">${copy.footer}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}
