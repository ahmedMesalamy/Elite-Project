import { NextResponse } from 'next/server'

import { getDictionary, toLocale } from '@/i18n'
import { getPayloadClient } from '@/lib/payload'

export const runtime = 'nodejs'

/**
 * Changes a signed-in customer's password, after proving they know the current
 * one.
 *
 * Payload's own update endpoint will change a password for anyone holding a
 * valid session and ignores `currentPassword` entirely, which makes an
 * unattended logged-in browser enough to take an account over for good. The
 * `beforeChange` hook on Customers now refuses that, and this route is the only
 * caller allowed through — it sets the context flag the hook looks for, and
 * only after the check below has passed.
 *
 * The check itself is a login attempt: Payload exposes no "verify this
 * password" primitive, and `login` is the same comparison the sign-in form
 * makes, including the lockout counter that limits guessing.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as {
    currentPassword?: string
    password?: string
    locale?: string
  }
  const dict = getDictionary(toLocale(body.locale))

  if (!body.currentPassword || !body.password) {
    return NextResponse.json({ error: dict.account.passwordChangeFailed }, { status: 400 })
  }

  const payload = await getPayloadClient()
  const { user } = await payload.auth({ headers: request.headers })
  if (!user || user.collection !== 'customers') {
    return NextResponse.json({ error: dict.account.passwordChangeFailed }, { status: 401 })
  }

  try {
    await payload.login({
      collection: 'customers',
      data: { email: user.email, password: body.currentPassword },
    })
  } catch {
    // Wrong current password, or the account is temporarily locked after too
    // many attempts. Same answer either way — saying which would help a guesser.
    return NextResponse.json({ error: dict.account.currentPasswordWrong }, { status: 403 })
  }

  try {
    await payload.update({
      collection: 'customers',
      id: user.id,
      data: { password: body.password },
      overrideAccess: true,
      context: { currentPasswordVerified: true },
    })
  } catch {
    return NextResponse.json({ error: dict.account.passwordChangeFailed }, { status: 400 })
  }

  return NextResponse.json({ ok: true })
}
