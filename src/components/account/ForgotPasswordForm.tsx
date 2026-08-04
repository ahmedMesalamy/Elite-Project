'use client'

import Link from 'next/link'
import { useState, type FormEvent } from 'react'

import { useI18n } from '@/components/i18n/I18nProvider'

const fieldClass =
  'w-full rounded-sm border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:outline-none dark:border-stone-500 dark:bg-stone-900 dark:text-stone-100 dark:focus:border-stone-200'

export function ForgotPasswordForm() {
  const { dict, href } = useI18n()
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setLoading(true)
    setError(null)
    try {
      // Payload mails the reset link and answers 200 whether or not the address
      // is on file, so we show the same confirmation either way.
      const response = await fetch('/api/customers/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      if (!response.ok) throw new Error(dict.account.resetRequestFailed)
      setSent(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : dict.account.resetRequestFailed)
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="space-y-6 text-center">
        <p className="rounded-sm border border-stone-200 bg-stone-50 px-4 py-6 text-sm leading-relaxed text-stone-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300">
          {dict.account.resetLinkSent}
        </p>
        <Link
          href={href('/account/login')}
          className="inline-block text-sm text-stone-500 underline underline-offset-4 hover:text-stone-900 dark:text-antique dark:hover:text-stone-100"
        >
          {dict.account.backToSignIn}
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="email" className="text-sm text-stone-600 dark:text-antique">
          {dict.account.email}
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          // Email addresses are always Latin — keep the field LTR even in Arabic
          // so the caret and the text start on the same side the user expects.
          dir="ltr"
          className={`mt-1 ${fieldClass}`}
        />
      </div>

      {error && <p className="text-sm text-red-600 dark:text-red-400">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full rounded-sm bg-stone-900 px-6 py-3 text-sm font-medium tracking-wide text-white uppercase transition enabled:hover:bg-stone-800 disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:enabled:hover:bg-white"
      >
        {loading ? dict.account.sendingResetLink : dict.account.sendResetLink}
      </button>

      <p className="text-center text-sm text-stone-500 dark:text-antique">
        <Link
          href={href('/account/login')}
          className="underline underline-offset-4 hover:text-stone-900 dark:hover:text-stone-100"
        >
          {dict.account.backToSignIn}
        </Link>
      </p>
    </form>
  )
}
