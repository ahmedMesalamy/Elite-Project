import { nodemailerAdapter } from '@payloadcms/email-nodemailer'
import type { PayloadRequest } from 'payload'

import { DEFAULT_LOCALE, type Locale, isLocale, LOCALE_DIR } from '@/i18n/config'

export { SERVER_URL } from './server-url'

/**
 * The SMTP transport, built from env vars.
 *
 * Returns `undefined` when SMTP isn't configured, which leaves Payload on its
 * built-in console adapter — that adapter only logs
 * "Email attempted without being configured", which is exactly why password
 * resets silently went nowhere. Set the SMTP_* vars (see .env.example) to make
 * mail actually leave the machine.
 */
export function buildEmailAdapter() {
  const host = process.env.SMTP_HOST
  if (!host) {
    console.warn(
      '[email] SMTP_HOST is not set — password-reset emails will only be logged to the console, not sent. See .env.example.',
    )
    return undefined
  }

  // Port 465 is implicit TLS; everything else (587, 25, 1025) starts plaintext
  // and upgrades via STARTTLS.
  const port = Number(process.env.SMTP_PORT || 587)
  const user = process.env.SMTP_USER
  const pass = process.env.SMTP_PASS
  const fromAddress = process.env.SMTP_FROM_ADDRESS || 'no-reply@elite-store.local'

  // One line at startup naming the transport this deployment will actually use.
  //
  // Deliberately non-sensitive — the host, port, sender and the *account name*
  // mail authenticates as, never the password. It earns its place the day
  // "the shop says nothing arrives": an order can be saved, `sendEmail` can
  // resolve, and mail can still go nowhere a person will look, because the
  // transport is a stale account or a catch-all left over from an earlier
  // setup. Without this the only way to tell which server is in play is to
  // read a write-only secret, which cannot be read. With it, the answer is in
  // the logs of the first cold start.
  console.info(
    `[email] transport ready: host=${host} port=${port} from=${fromAddress}` +
      (user ? ` auth=${user}` : ' auth=(none)'),
  )

  return nodemailerAdapter({
    defaultFromAddress: fromAddress,
    defaultFromName: process.env.SMTP_FROM_NAME || 'Elite Store',
    transportOptions: {
      host,
      port,
      secure: port === 465,
      // Local dev catchers (Mailpit, MailHog, Inbucket) accept anonymous mail.
      ...(user && pass ? { auth: { user, pass } } : {}),
    },
  })
}

/**
 * Best-effort locale for a transactional email.
 *
 * The forgot-password endpoint carries no locale of its own, so we read the
 * `NEXT_LOCALE` cookie the proxy sets on every storefront visit. Falls back to
 * English for admin requests and anything unrecognised.
 */
export function localeFromRequest(req?: PayloadRequest): Locale {
  const cookie = req?.headers?.get?.('cookie')
  const match = cookie?.match(/(?:^|;\s*)NEXT_LOCALE=([^;]+)/)
  const value = match?.[1] && decodeURIComponent(match[1])
  return isLocale(value) ? value : DEFAULT_LOCALE
}

type ResetEmailCopy = {
  subject: string
  heading: string
  body: string
  cta: string
  fallback: string
  ignore: string
  expiry: string
}

const RESET_COPY: Record<Locale, ResetEmailCopy> = {
  en: {
    subject: 'Reset your Elite Store password',
    heading: 'Reset your password',
    body: 'We received a request to set a new password for your account. Click the button below to choose one.',
    cta: 'Set a new password',
    fallback: 'If the button does not work, paste this link into your browser:',
    ignore:
      'Did not request this? You can safely ignore this email — your password will not change.',
    expiry: 'This link expires in one hour.',
  },
  ar: {
    subject: 'إعادة تعيين كلمة المرور — متجر إيليت',
    heading: 'إعادة تعيين كلمة المرور',
    body: 'وصلنا طلب لتعيين كلمة مرور جديدة لحسابك. اضغط على الزر أدناه لاختيار كلمة مرور جديدة.',
    cta: 'تعيين كلمة مرور جديدة',
    fallback: 'إذا لم يعمل الزر، انسخ هذا الرابط والصقه في متصفحك:',
    ignore: 'لم تطلب ذلك؟ يمكنك تجاهل هذه الرسالة بأمان — لن تتغير كلمة مرورك.',
    expiry: 'تنتهي صلاحية هذا الرابط خلال ساعة واحدة.',
  },
}

export function resetPasswordSubject(locale: Locale): string {
  return RESET_COPY[locale].subject
}

/**
 * The reset-password email body.
 *
 * Table-based layout with inline styles — email clients strip <style> blocks
 * and have no flexbox, so this is the format that survives them.
 */
export function resetPasswordEmailHTML({ locale, url }: { locale: Locale; url: string }): string {
  const copy = RESET_COPY[locale]
  const dir = LOCALE_DIR[locale]
  const align = dir === 'rtl' ? 'right' : 'left'

  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
  <body style="margin:0;padding:0;background:#f5f5f4;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#ffffff;border:1px solid #e7e5e4;border-radius:4px;">
            <tr>
              <td style="padding:32px;text-align:${align};" dir="${dir}">
                <p style="margin:0 0 24px;font-size:13px;letter-spacing:0.18em;text-transform:uppercase;color:#78716c;">Elite Store</p>
                <h1 style="margin:0 0 16px;font-size:24px;font-weight:600;color:#1c1917;">${copy.heading}</h1>
                <p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:#57534e;">${copy.body}</p>
                <table role="presentation" cellpadding="0" cellspacing="0">
                  <tr>
                    <td style="background:#1c1917;border-radius:2px;">
                      <a href="${url}" style="display:inline-block;padding:14px 28px;font-size:14px;font-weight:500;letter-spacing:0.08em;text-transform:uppercase;color:#ffffff;text-decoration:none;">${copy.cta}</a>
                    </td>
                  </tr>
                </table>
                <p style="margin:24px 0 8px;font-size:13px;line-height:1.6;color:#78716c;">${copy.fallback}</p>
                <p style="margin:0 0 24px;font-size:13px;word-break:break-all;" dir="ltr"><a href="${url}" style="color:#1c1917;">${url}</a></p>
                <p style="margin:0 0 8px;font-size:13px;color:#a8a29e;">${copy.expiry}</p>
                <p style="margin:0;font-size:13px;line-height:1.6;color:#a8a29e;">${copy.ignore}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`
}
