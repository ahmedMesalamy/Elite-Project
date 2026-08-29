import type { Payload } from 'payload'

import { LOCALE_DIR, type Locale, toLocale, withLocale } from '@/i18n'
import type { Order } from '@/payload-types'

import { colorLabel } from './colors'
import { formatPrice } from './format'
import { resolveOrderNotification } from './order-notifications'
import { SERVER_URL } from './server-url'

/**
 * The two emails an order sends, and the layout they share.
 *
 * One goes to the shopper — written in the language they checked out in, since
 * an order can be emailed long after the browser that placed it is gone and
 * there is no cookie or Accept-Language left to infer it from. The other goes
 * to the shop, and is the whole point of the feature while online payment is
 * off: it carries the name, the phone number and the address in full, because
 * somebody has to ring the shopper to confirm the order and they should not
 * have to open the admin panel to find out who.
 *
 * Both are table-and-inline-styles throughout. Email clients strip <style>
 * blocks and have no flexbox; this is the construction that survives them.
 */

/* -------------------------------------------------------------------------- */
/* Copy                                                                       */
/* -------------------------------------------------------------------------- */

type OrderEmailCopy = {
  /** Subject and heading for a paid order (the Stripe path). */
  paidSubject: (orderNumber: string) => string
  paidHeading: string
  paidBody: string
  /** …and for one placed without payment, which is every order for now. */
  receivedSubject: (orderNumber: string) => string
  receivedHeading: string
  receivedBody: string
  /** The reassurance under the summary: we will call you. */
  nextSteps: string
  itemsHeading: string
  subtotal: string
  discount: string
  shipping: string
  free: string
  total: string
  payOnDelivery: string
  deliveryHeading: string
  contactHeading: string
  estimateLabel: string
  notesHeading: string
  footer: string
  /** The same block on the shop's copy, where "your" would be wrong. */
  adminNotesHeading: string
  /* The shop's own copy. */
  adminSubject: (orderNumber: string, name: string) => string
  adminHeading: string
  adminBody: string
  adminCta: string
  name: string
  phone: string
  email: string
  governorate: string
  language: string
  placedAt: string
}

const COPY: Record<Locale, OrderEmailCopy> = {
  en: {
    paidSubject: (orderNumber) => `Order ${orderNumber} confirmed — Elite Store`,
    paidHeading: 'Thank you for your order',
    paidBody:
      'We have received your payment and your order is being prepared. Here is what you bought.',
    receivedSubject: (orderNumber) => `We received your order ${orderNumber} — Elite Store`,
    receivedHeading: 'Thank you for your order',
    receivedBody: 'We have received your order. Here is everything you asked for.',
    nextSteps:
      'One of our team will call you shortly on the number below to confirm your order and arrange delivery. You pay in cash when it arrives — nothing is charged before then.',
    itemsHeading: 'Your order',
    subtotal: 'Subtotal',
    discount: 'Offer discount',
    shipping: 'Delivery',
    free: 'Free',
    total: 'Total',
    payOnDelivery: 'Payable in cash on delivery',
    deliveryHeading: 'Delivering to',
    contactHeading: 'We will call you on',
    estimateLabel: 'Estimated delivery',
    notesHeading: 'Your notes',
    footer: 'Questions about this order? Reply to this email and we will help.',
    adminNotesHeading: 'Notes from the customer',
    adminSubject: (orderNumber, name) => `New order ${orderNumber} from ${name}`,
    adminHeading: 'New order',
    adminBody: 'This order is waiting to be confirmed. Call the number below to arrange delivery.',
    adminCta: 'Open this order in the dashboard',
    name: 'Name',
    phone: 'Phone',
    email: 'Email',
    governorate: 'Governorate',
    language: 'Shops in',
    placedAt: 'Placed',
  },
  ar: {
    paidSubject: (orderNumber) => `تم تأكيد الطلب ${orderNumber} — متجر إيليت`,
    paidHeading: 'شكرًا لك على طلبك',
    paidBody: 'استلمنا دفعتك ويجري تجهيز طلبك. إليك ما اشتريته.',
    receivedSubject: (orderNumber) => `استلمنا طلبك ${orderNumber} — متجر إيليت`,
    receivedHeading: 'شكرًا لك على طلبك',
    receivedBody: 'وصلنا طلبك. إليك كل ما طلبته.',
    nextSteps:
      'سيتصل بك أحد فريقنا قريبًا على الرقم أدناه لتأكيد طلبك وترتيب التوصيل. الدفع نقدًا عند الاستلام — ولن يُخصم منك شيء قبل ذلك.',
    itemsHeading: 'طلبك',
    subtotal: 'المجموع الفرعي',
    discount: 'خصم العرض',
    shipping: 'الشحن',
    free: 'مجاني',
    total: 'الإجمالي',
    payOnDelivery: 'يُدفع نقدًا عند الاستلام',
    deliveryHeading: 'التوصيل إلى',
    contactHeading: 'سنتصل بك على',
    estimateLabel: 'مدة التوصيل المتوقعة',
    notesHeading: 'ملاحظاتك',
    footer: 'لديك سؤال عن هذا الطلب؟ ردّ على هذه الرسالة وسنساعدك.',
    adminNotesHeading: 'ملاحظات من العميل',
    adminSubject: (orderNumber, name) => `طلب جديد ${orderNumber} من ${name}`,
    adminHeading: 'طلب جديد',
    adminBody: 'هذا الطلب بانتظار التأكيد. اتصل بالرقم أدناه لترتيب التوصيل.',
    adminCta: 'افتح هذا الطلب في لوحة التحكم',
    name: 'الاسم',
    phone: 'الهاتف',
    email: 'البريد الإلكتروني',
    governorate: 'المحافظة',
    language: 'يتسوّق بـ',
    placedAt: 'تاريخ الطلب',
  },
}

const LANGUAGE_NAME: Record<Locale, string> = { en: 'English', ar: 'العربية' }

const escapeHtml = (value: string): string =>
  value.replace(
    /[&<>"']/g,
    (character) =>
      ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ??
      character,
  )

/* -------------------------------------------------------------------------- */
/* Sending                                                                    */
/* -------------------------------------------------------------------------- */

/**
 * Everything an order email needs that is not on the order itself.
 *
 * `estimate` comes from the governorate row rather than the order, because it
 * is the shop's current promise about that destination rather than a figure
 * frozen at the time of purchase.
 */
type OrderEmailContext = { estimate?: string | null }

/**
 * Sends the confirmation for a paid order. Resolves quietly if there is no
 * address to send to.
 */
export async function sendOrderConfirmation(payload: Payload, order: Order): Promise<void> {
  const to = recipientFor(order)
  if (!to) return

  const locale = toLocale(order.locale ?? undefined)
  await payload.sendEmail({
    to,
    subject: COPY[locale].paidSubject(`#${order.id}`),
    html: orderEmailHTML(order, locale, { paid: true }),
  })
}

/**
 * Sends both halves of a newly placed, unpaid order: the shopper's copy and
 * the shop's.
 *
 * Each is attempted independently. A shopper whose mail server bounces must
 * not cost the shop its own notification — that copy is the only record
 * anybody is going to act on — so one failing is logged and the other still
 * goes out. Neither failing stops the order, which is already saved by the
 * time this runs.
 */
export async function sendOrderPlacedEmails(
  payload: Payload,
  order: Order,
  context: OrderEmailContext = {},
): Promise<void> {
  const locale = toLocale(order.locale ?? undefined)
  const to = recipientFor(order)

  if (to) {
    try {
      await payload.sendEmail({
        to,
        subject: COPY[locale].receivedSubject(`#${order.id}`),
        html: orderEmailHTML(order, locale, { paid: false, ...context }),
      })
      // The shopper's copy goes to the address entered at checkout — not to the
      // shop. Logged so "the confirmation went to the wrong place" can be
      // settled by reading where it actually went rather than by guessing.
      payload.logger.info({ orderId: order.id, to }, 'Order confirmation sent to customer')
    } catch (error) {
      payload.logger.error({ err: error, orderId: order.id }, 'Customer order email failed')
    }
  } else {
    payload.logger.warn({ orderId: order.id }, 'Order has no email address; no customer copy sent')
  }

  try {
    const { recipients, locale: adminLocale } = await resolveOrderNotification(payload)
    if (recipients.length === 0) {
      payload.logger.error(
        { orderId: order.id },
        'No order-notification recipient configured — nobody was told about this order. Set one in Site Settings → Orders.',
      )
      return
    }
    await payload.sendEmail({
      to: recipients.join(', '),
      subject: COPY[adminLocale].adminSubject(`#${order.id}`, order.customerName || '—'),
      html: adminOrderEmailHTML(order, adminLocale, context),
    })
    // The shop's own notification, to whatever Site Settings → Orders holds —
    // the dynamic address, resolved fresh per order.
    payload.logger.info(
      { orderId: order.id, to: recipients.join(', ') },
      'Order notification sent to shop',
    )
  } catch (error) {
    payload.logger.error({ err: error, orderId: order.id }, 'Shop order notification failed')
  }
}

/** The address the shopper's copy goes to — the order's, or their account's. */
const recipientFor = (order: Order): string | null =>
  order.email ?? (typeof order.customer === 'object' ? (order.customer?.email ?? null) : null)

/* -------------------------------------------------------------------------- */
/* Shared markup                                                              */
/* -------------------------------------------------------------------------- */

/** The outer card every one of these emails is drawn in. */
function shell(locale: Locale, body: string, maxWidth = 520): string {
  const dir = LOCALE_DIR[locale]
  const align = dir === 'rtl' ? 'right' : 'left'

  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:${maxWidth}px;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
            <tr>
              <td style="padding:32px;text-align:${align};" dir="${dir}">
                <p style="margin:0 0 24px;font-size:13px;letter-spacing:0.18em;text-transform:uppercase;color:#78716c;">Elite Store</p>
                ${body}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}

/** One line of the items table. */
function itemRows(order: Order, locale: Locale, align: string, opposite: string): string {
  return (order.items ?? [])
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
}

/** The subtotal / discount / delivery / total block, shared by both emails. */
function summaryTable(order: Order, locale: Locale, align: string, opposite: string): string {
  const copy = COPY[locale]
  // Orders placed before delivery was charged have no subtotal recorded; the
  // total is the only figure that was ever true for them.
  const subtotal = order.subtotal ?? order.total
  const shipping = order.shipping ?? 0
  // Likewise for orders placed before the offers existed, and for every order
  // placed while the free-item offer was switched off.
  const discount = order.discount ?? 0

  const row = (label: string, value: string, bold = false, tone = '#1c1917') => `<tr>
      <td style="padding:4px 0;font-size:14px;color:${bold ? '#1c1917' : '#57534e'};font-weight:${bold ? '600' : '400'};text-align:${align};">${label}</td>
      <td style="padding:4px 0;font-size:14px;color:${tone};font-weight:${bold ? '600' : '400'};text-align:${opposite};white-space:nowrap;">${value}</td>
    </tr>`

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:16px;">
    ${row(copy.subtotal, escapeHtml(formatPrice(subtotal, locale)))}
    ${
      // Only shown when the offer actually took something off, so a receipt
      // never carries a line reading "Offer discount $0.00" and inviting the
      // question of which offer that was.
      discount > 0
        ? row(
            copy.discount,
            // `dir="ltr"` on the value so the minus stays on the left of the
            // number in Arabic mail too — email clients have no
            // `unicode-bidi: isolate` to lean on.
            `<span dir="ltr">−${escapeHtml(formatPrice(discount, locale))}</span>`,
            false,
            '#047857',
          )
        : ''
    }
    ${row(copy.shipping, shipping === 0 ? copy.free : escapeHtml(formatPrice(shipping, locale)))}
    ${row(copy.total, escapeHtml(formatPrice(order.total, locale)), true)}
  </table>`
}

/**
 * The delivery address, as lines, or [] when there is nothing to print.
 *
 * City and governorate share a line, joined by the comma of the language the
 * email is written in — U+060C for Arabic, an ordinary one otherwise. A Latin
 * comma dropped into Arabic text is the sort of detail that reads as machine
 * output, and the Arabic comma in an English address reads as a mistake.
 */
function addressLines(order: Order, locale: Locale): string[] {
  const address = order.shippingAddress
  if (!address) return []
  const comma = locale === 'ar' ? '، ' : ', '
  return [
    address.line1,
    address.line2,
    address.landmark,
    [address.city, address.state].filter(Boolean).join(comma).trim(),
    address.postalCode,
    address.country,
  ]
    .filter((line): line is string => Boolean(line && String(line).trim()))
    .map((line) => String(line).trim())
}

/** A labelled block of text, or '' when the text is empty. */
function labelledBlock(label: string, value: string, align: string, dir: string): string {
  if (!value) return ''
  return `<p style="margin:24px 0 4px;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;color:#78716c;text-align:${align};">${label}</p>
     <p style="margin:0;font-size:14px;line-height:1.6;color:#57534e;text-align:${align};" dir="${dir}">${value}</p>`
}

/* -------------------------------------------------------------------------- */
/* The shopper's copy                                                         */
/* -------------------------------------------------------------------------- */

export function orderEmailHTML(
  order: Order,
  locale: Locale,
  options: OrderEmailContext & { paid: boolean },
): string {
  const copy = COPY[locale]
  const dir = LOCALE_DIR[locale]
  const align = dir === 'rtl' ? 'right' : 'left'
  const opposite = dir === 'rtl' ? 'left' : 'right'

  const heading = options.paid ? copy.paidHeading : copy.receivedHeading
  const intro = options.paid ? copy.paidBody : copy.receivedBody

  // Only on an unpaid order, and only where there is a number to call: promising
  // a phone call to somebody who did not leave a phone number is worse than
  // saying nothing.
  const nextSteps =
    !options.paid && order.phone
      ? `<p style="margin:0 0 24px;padding:12px 16px;background:#f5f5f4;border-radius:4px;font-size:14px;line-height:1.6;color:#44403c;text-align:${align};">${copy.nextSteps}</p>`
      : ''

  const address = addressLines(order, locale)
  const estimate = options.estimate?.trim()

  return shell(
    locale,
    `<h1 style="margin:0 0 16px;font-size:24px;font-weight:600;color:#1c1917;text-align:${align};">${heading}</h1>
     <p style="margin:0 0 8px;font-size:15px;line-height:1.6;color:#57534e;text-align:${align};">${escapeHtml(intro)}</p>
     <p style="margin:0 0 24px;font-size:14px;color:#78716c;text-align:${align};" dir="ltr">#${order.id}</p>

     ${nextSteps}

     <p style="margin:0 0 8px;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;color:#78716c;text-align:${align};">${copy.itemsHeading}</p>
     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e7e5e4;border-bottom:1px solid #e7e5e4;">
       ${itemRows(order, locale, align, opposite)}
     </table>

     ${summaryTable(order, locale, align, opposite)}
     ${
       // Says what the total actually means on an order nobody has been
       // charged for, so "Total" is not mistaken for a receipt.
       options.paid
         ? ''
         : `<p style="margin:8px 0 0;font-size:13px;color:#78716c;text-align:${opposite};">${copy.payOnDelivery}</p>`
     }

     ${labelledBlock(copy.contactHeading, order.phone ? `<a href="tel:${encodeURIComponent(order.phone)}" style="color:#1c1917;" dir="ltr">${escapeHtml(order.phone)}</a>` : '', align, dir)}
     ${labelledBlock(copy.deliveryHeading, address.map((line) => escapeHtml(line)).join('<br />'), align, dir)}
     ${labelledBlock(copy.estimateLabel, estimate ? escapeHtml(estimate) : '', align, dir)}
     ${labelledBlock(copy.notesHeading, order.notes ? escapeHtml(order.notes).replace(/\n/g, '<br />') : '', align, dir)}

     <p style="margin:32px 0 0;font-size:13px;line-height:1.6;color:#a8a29e;text-align:${align};">${copy.footer}</p>`,
  )
}

/**
 * Kept for the Stripe path, which called this by name.
 *
 * @deprecated Prefer `orderEmailHTML(order, locale, { paid: true })`.
 */
export const orderConfirmationHTML = (order: Order, locale: Locale): string =>
  orderEmailHTML(order, locale, { paid: true })

/* -------------------------------------------------------------------------- */
/* The shop's copy                                                            */
/* -------------------------------------------------------------------------- */

/**
 * The order as the person picking up the phone needs it.
 *
 * The contact details come first and the goods come second, which is the
 * reverse of the shopper's copy — and correct for this reader, whose next
 * action is dialling a number rather than checking a size. The phone number is
 * a `tel:` link so it is one tap from a phone, and the address is printed in
 * full rather than summarised, because a courier brief assembled from a partial
 * address is how a parcel gets lost.
 */
export function adminOrderEmailHTML(
  order: Order,
  locale: Locale,
  context: OrderEmailContext = {},
): string {
  const copy = COPY[locale]
  const dir = LOCALE_DIR[locale]
  const align = dir === 'rtl' ? 'right' : 'left'
  const opposite = dir === 'rtl' ? 'left' : 'right'

  const detail = (label: string, value: string) =>
    value
      ? `<tr>
          <td style="padding:6px 0;font-size:13px;color:#78716c;text-align:${align};white-space:nowrap;vertical-align:top;width:35%;">${label}</td>
          <td style="padding:6px 0;font-size:14px;color:#1c1917;text-align:${align};font-weight:500;">${value}</td>
        </tr>`
      : ''

  const address = addressLines(order, locale)
  const estimate = context.estimate?.trim()
  // The shopper's locale, named in the reader's language — it is what tells
  // whoever calls which language to open with.
  const shopperLocale = toLocale(order.locale ?? undefined)
  const adminUrl = `${SERVER_URL}/admin/collections/orders/${order.id}`

  return shell(
    locale,
    `<h1 style="margin:0 0 8px;font-size:24px;font-weight:600;color:#1c1917;text-align:${align};">${copy.adminHeading}</h1>
     <p style="margin:0 0 4px;font-size:14px;color:#78716c;text-align:${align};" dir="ltr">#${order.id}</p>
     <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#57534e;text-align:${align};">${copy.adminBody}</p>

     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e7e5e4;border-bottom:1px solid #e7e5e4;padding:8px 0;">
       ${detail(copy.name, escapeHtml(order.customerName ?? ''))}
       ${
         order.phone
           ? detail(
               copy.phone,
               `<a href="tel:${encodeURIComponent(order.phone)}" style="color:#1c1917;font-size:18px;text-decoration:none;" dir="ltr">${escapeHtml(order.phone)}</a>`,
             )
           : ''
       }
       ${
         order.email
           ? detail(
               copy.email,
               `<a href="mailto:${encodeURIComponent(order.email)}" style="color:#1c1917;" dir="ltr">${escapeHtml(order.email)}</a>`,
             )
           : ''
       }
       ${detail(copy.governorate, escapeHtml(order.shippingAddress?.state ?? ''))}
       ${detail(copy.language, escapeHtml(LANGUAGE_NAME[shopperLocale]))}
       ${detail(copy.placedAt, escapeHtml(new Date(order.createdAt).toLocaleString('en-GB', { timeZone: 'Africa/Cairo' })))}
     </table>

     ${labelledBlock(copy.deliveryHeading, address.map((line) => escapeHtml(line)).join('<br />'), align, dir)}
     ${labelledBlock(copy.estimateLabel, estimate ? escapeHtml(estimate) : '', align, dir)}
     ${labelledBlock(copy.adminNotesHeading, order.notes ? escapeHtml(order.notes).replace(/\n/g, '<br />') : '', align, dir)}

     <p style="margin:24px 0 8px;font-size:13px;letter-spacing:0.12em;text-transform:uppercase;color:#78716c;text-align:${align};">${copy.itemsHeading}</p>
     <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #e7e5e4;border-bottom:1px solid #e7e5e4;">
       ${itemRows(order, locale, align, opposite)}
     </table>

     ${summaryTable(order, locale, align, opposite)}
     <p style="margin:8px 0 0;font-size:13px;color:#78716c;text-align:${opposite};">${copy.payOnDelivery}</p>

     <table role="presentation" cellpadding="0" cellspacing="0" style="margin-top:28px;">
       <tr>
         <td style="background:#1c1917;border-radius:2px;">
           <a href="${adminUrl}" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:500;letter-spacing:0.08em;text-transform:uppercase;color:#ffffff;text-decoration:none;">${copy.adminCta}</a>
         </td>
       </tr>
     </table>`,
    560,
  )
}

/** Where the shopper can see this order, for anyone assembling a link by hand. */
export const orderPathFor = (order: Order, locale: Locale): string =>
  withLocale(locale, `/account/orders/${order.id}`)
