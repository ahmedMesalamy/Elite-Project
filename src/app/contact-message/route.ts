import { NextResponse } from 'next/server'

import { getDictionary, toLocale } from '@/i18n'
import {
  contactEmailHTML,
  contactEmailSubject,
  resolveContactRecipients,
} from '@/lib/contact-email'
import { looksLikeBot, parseContactDetails, validateContactDetails } from '@/lib/contact-form'
import { getPayloadClient } from '@/lib/payload'
import { clientKey, rateLimit } from '@/lib/rate-limit'

export const runtime = 'nodejs'

/** Five messages an hour from one address is far more than anybody writes. */
const LIMIT = 5
const WINDOW_MS = 60 * 60 * 1000

/**
 * Receives a message from the contact page.
 *
 * The order of operations is the whole design, and it is deliberate:
 *
 *   1. Validate, with the same function the browser already ran.
 *   2. **Write the row.** This happens before the email and its failure is the
 *      only one that fails the request. Email is best-effort — SMTP goes down,
 *      credentials expire, a mailbox fills up — and a shopper who has been told
 *      their message was sent should be right about that. The row in the panel
 *      is what makes them right.
 *   3. Email the shop, and record on the row whether that worked. A shop that
 *      stops receiving mail can then see messages arriving with "Emailed to
 *      you" unticked, rather than concluding nobody has written.
 *
 * The reply-to is the sender's own address, so answering from a mail client
 * reaches them without anybody copying an address out of the panel.
 */
export async function POST(request: Request) {
  let payloadLogger: { error: (obj: unknown, msg: string) => void } | null = null

  try {
    const body = (await request.json()) as { locale?: string; details?: unknown }
    const locale = toLocale(body.locale)
    const dict = getDictionary(locale)
    const details = parseContactDetails(body.details)

    /**
     * A bot gets the same response a person does.
     *
     * Telling it that it was caught is free information for whoever is writing
     * it, and there is no cost to the silence: a real shopper never fills this
     * field in, so nobody legitimate is being quietly dropped.
     */
    if (looksLikeBot(details)) {
      return NextResponse.json({ ok: true })
    }

    const errors = validateContactDetails(details, dict)
    if (Object.keys(errors).length > 0) {
      return NextResponse.json({ ok: false, errors }, { status: 400 })
    }

    // After validation, so a flood of malformed requests is rejected without
    // spending anybody's allowance, and before the database, so the limit
    // actually protects something.
    const limit = rateLimit(`contact:${clientKey(request)}`, LIMIT, WINDOW_MS)
    if (!limit.ok) {
      return NextResponse.json(
        { ok: false, message: dict.contact.errors.tooMany },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfter) } },
      )
    }

    const payload = await getPayloadClient()
    payloadLogger = payload.logger

    const saved = await payload.create({
      collection: 'contact-messages',
      data: {
        name: details.name,
        email: details.email,
        phone: details.phone || null,
        subject: details.subject,
        message: details.message,
        locale,
        handled: false,
        emailed: false,
      },
    })

    try {
      const recipients = await resolveContactRecipients(payload)
      if (recipients.length === 0) {
        payload.logger.error(
          { messageId: saved.id },
          'No contact recipient configured — the message was saved but nobody was emailed. Set an address in Site Settings → Contact, or under Orders.',
        )
      } else {
        await payload.sendEmail({
          to: recipients.join(', '),
          // Written in the shopper's language, because the subject line quotes
          // theirs and the body is their words — an English wrapper around an
          // Arabic message helps nobody.
          replyTo: details.email,
          subject: contactEmailSubject(locale, details.subject),
          html: contactEmailHTML(details, locale),
        })
        await payload.update({
          collection: 'contact-messages',
          id: saved.id,
          data: { emailed: true },
        })
        // Where the message went — Site Settings → Contact's address, or the
        // order recipients it falls back to. Logged so a "didn't arrive" can be
        // read rather than guessed.
        payload.logger.info(
          { messageId: saved.id, to: recipients.join(', ') },
          'Contact message emailed to shop',
        )
      }
    } catch (error) {
      // Logged, not surfaced. The message is saved; the shopper has nothing to
      // do differently, and telling them to try again would only duplicate it.
      payload.logger.error({ err: error, messageId: saved.id }, 'Contact email failed')
    }

    return NextResponse.json({ ok: true })
  } catch (error) {
    payloadLogger?.error({ err: error }, 'Contact message failed')
    return NextResponse.json({ ok: false }, { status: 500 })
  }
}
